import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.service';
import {
  decryptSecret,
  encryptSecret,
  generateSecureToken,
  hashPassword,
  sha256,
  verifyPassword,
} from '../common/security/crypto.util';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly queueService: QueueService,
    private readonly audit: AuditService,
  ) {}

  private async enqueueVerificationEmail(email: string, fullName: string, verificationToken: string) {
    const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const verifyUrl = `${appUrl}/register?token=${encodeURIComponent(verificationToken)}`;
    await this.queueService.enqueueJob({
      queueName: 'notifications',
      jobName: 'send_email',
      payload: {
        to: email,
        subject: 'Verify your ZARA CRM email address',
        html: `<p>Welcome to ZARA CRM, ${fullName}.</p><p>Use this verification token to confirm your email:</p><p><b style="font-size:16px;letter-spacing:0.5px;">${verificationToken}</b></p><p>Or open this link: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
      },
    });
  }

  async register(dto: { fullName: string; email: string; password: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password);
    const verificationToken = generateSecureToken(24);

    const user = await this.prisma.user.create({
      data: {
        email,
        fullName: dto.fullName.trim(),
        passwordHash,
        emailVerified: false,
        emailVerificationToken: sha256(verificationToken),
        profile: { create: { timezone: 'UTC' } },
      },
      select: { id: true, email: true, fullName: true, emailVerified: true, createdAt: true },
    });

    await this.enqueueVerificationEmail(email, user.fullName, verificationToken);

    await this.audit.log({
      actorUserId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
    });

    return {
      user,
      emailConfigured: await this.queueService.isEmailConfiguredAsync(),
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken: verificationToken } : {}),
    };
  }

  async verifyEmail(token: string) {
    const tokenHash = sha256(token.trim());
    const user = await this.prisma.user.findFirst({
      where: { emailVerificationToken: tokenHash },
    });
    if (!user) {
      throw new BadRequestException('Invalid or expired email verification token');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, emailVerificationToken: null },
    });

    await this.audit.log({
      actorUserId: user.id,
      action: 'EMAIL_VERIFIED',
      entityType: 'User',
      entityId: user.id,
    });

    return { verified: true, email: user.email };
  }

  async resendVerification(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const emailConfigured = await this.queueService.isEmailConfiguredAsync();
    if (!user || user.emailVerified) {
      return { sent: true, emailConfigured };
    }

    const verificationToken = generateSecureToken(24);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerificationToken: sha256(verificationToken) },
    });

    await this.enqueueVerificationEmail(email, user.fullName, verificationToken);

    return {
      sent: true,
      emailConfigured,
      ...(process.env.NODE_ENV !== 'production' ? { devVerificationToken: verificationToken } : {}),
    };
  }

  async login(
    dto: { email: string; password: string; mfaCode?: string },
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const email = dto.email.trim().toLowerCase();

    // Brute-force protection: max 10 failed attempts in 15 minutes
    const windowStart = new Date(Date.now() - 15 * 60 * 1000);
    const failedCount = await this.prisma.loginAttempt.count({
      where: { email, succeeded: false, createdAt: { gte: windowStart } },
    });
    if (failedCount >= 10) {
      throw new HttpException(
        'Too many failed login attempts. Please wait 15 minutes before retrying.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { mfaSetting: true },
    });

    if (!user || !(await verifyPassword(user.passwordHash, dto.password))) {
      await this.prisma.loginAttempt.create({
        data: {
          email,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          succeeded: false,
          reason: 'INVALID_CREDENTIALS',
        },
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is disabled or locked');
    }

    // MFA check
    if (user.mfaSetting?.enabled) {
      if (!dto.mfaCode) {
        return { mfaRequired: true, userId: user.id };
      }
      const secret = decryptSecret(user.mfaSetting.secretEnc);
      const validTotp = authenticator.check(dto.mfaCode.trim(), secret);
      const backups = Array.isArray(user.mfaSetting.backupCodes)
        ? (user.mfaSetting.backupCodes as string[])
        : [];
      const codeHash = sha256(dto.mfaCode.trim());
      const backupIndex = backups.indexOf(codeHash);

      if (!validTotp && backupIndex === -1) {
        await this.prisma.loginAttempt.create({
          data: { email, ipAddress: meta.ipAddress, succeeded: false, reason: 'INVALID_MFA' },
        });
        throw new UnauthorizedException('Invalid MFA verification code');
      }

      if (backupIndex >= 0) {
        const nextBackups = [...backups];
        nextBackups.splice(backupIndex, 1);
        await this.prisma.mfaSetting.update({
          where: { id: user.mfaSetting.id },
          data: { backupCodes: nextBackups },
        });
      }
    }

    await this.prisma.loginAttempt.create({
      data: { email, ipAddress: meta.ipAddress, userAgent: meta.userAgent, succeeded: true },
    });

    const tokens = await this.issueSessionTokens(user, meta);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const memberships = await this.getUserMemberships(user.id);

    await this.audit.log({
      actorUserId: user.id,
      action: 'USER_LOGIN',
      entityType: 'Session',
      entityId: tokens.sessionId,
      ipAddress: meta.ipAddress,
    });

    return {
      mfaRequired: false,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        emailVerified: user.emailVerified,
        isPlatformAdmin: user.isPlatformAdmin,
        mfaEnabled: Boolean(user.mfaSetting?.enabled),
      },
      organizations: memberships,
    };
  }

  private async issueSessionTokens(
    user: { id: string; email: string; fullName: string; isPlatformAdmin: boolean },
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt: refreshExpiresAt,
      },
    });

    const rawRefresh = generateSecureToken(32);
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        sessionId: session.id,
        tokenHash: sha256(rawRefresh),
        expiresAt: refreshExpiresAt,
      },
    });

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        fullName: user.fullName,
        sid: session.id,
        isPlatformAdmin: user.isPlatformAdmin,
      },
      {
        secret: process.env.JWT_ACCESS_SECRET || 'zara-dev-access-secret-change-me',
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
      },
    );

    return { sessionId: session.id, accessToken, refreshToken: rawRefresh };
  }

  async refreshTokens(rawRefreshToken: string) {
    const hash = sha256(rawRefreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hash },
      include: { user: true, session: true },
    });

    if (!stored || stored.expiresAt < new Date() || stored.session.revokedAt) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Refresh token reuse detection -> revoke entire session
    if (stored.revokedAt) {
      await this.prisma.session.update({
        where: { id: stored.sessionId },
        data: { revokedAt: new Date() },
      });
      await this.audit.log({
        actorUserId: stored.userId,
        action: 'REFRESH_TOKEN_REUSE_DETECTED',
        entityType: 'Session',
        entityId: stored.sessionId,
      });
      throw new UnauthorizedException('Refresh token reuse detected. Session revoked.');
    }

    const nextRaw = generateSecureToken(32);
    const nextToken = await this.prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        sessionId: stored.sessionId,
        tokenHash: sha256(nextRaw),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date(), replacedByTokenId: nextToken.id },
    });

    const accessToken = await this.jwtService.signAsync(
      {
        sub: stored.user.id,
        email: stored.user.email,
        fullName: stored.user.fullName,
        sid: stored.sessionId,
        isPlatformAdmin: stored.user.isPlatformAdmin,
      },
      {
        secret: process.env.JWT_ACCESS_SECRET || 'zara-dev-access-secret-change-me',
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
      },
    );

    return { accessToken, refreshToken: nextRaw };
  }

  async logoutSession(sessionId: string, userId: string) {
    await this.prisma.session.updateMany({
      where: { id: sessionId, userId },
      data: { revokedAt: new Date() },
    });
    await this.prisma.refreshToken.updateMany({
      where: { sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async logoutAllDevices(userId: string) {
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.audit.log({
      actorUserId: userId,
      action: 'LOGOUT_ALL_DEVICES',
      entityType: 'User',
      entityId: userId,
    });
    return { loggedOutAll: true };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) {
      return { sent: true };
    }
    const resetToken = generateSecureToken(24);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: sha256(resetToken),
        passwordResetExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    await this.queueService.enqueueJob({
      queueName: 'notifications',
      jobName: 'send_email',
      payload: {
        to: user.email,
        subject: 'Reset your ZARA CRM password',
        html: `<p>Your ZARA CRM password reset token is: <b>${resetToken}</b> (valid 1 hour)</p>`,
      },
    });
    return {
      sent: true,
      emailConfigured: await this.queueService.isEmailConfiguredAsync(),
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetToken: sha256(token.trim()),
        passwordResetExpiresAt: { gt: new Date() },
      },
    });
    if (!user) {
      throw new BadRequestException('Invalid or expired password reset token');
    }

    const passwordHash = await hashPassword(newPassword);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiresAt: null,
      },
    });
    await this.logoutAllDevices(user.id);
    await this.audit.log({
      actorUserId: user.id,
      action: 'PASSWORD_RESET',
      entityType: 'User',
      entityId: user.id,
    });
    return { reset: true };
  }

  async setupMfa(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email, 'ZARA CRM', secret);
    const qrCodeDataUrl = await QRCode.toDataURL(otpauth);
    const rawBackups = Array.from({ length: 6 }, () => generateSecureToken(4).toUpperCase());

    await this.prisma.mfaSetting.upsert({
      where: { userId },
      update: {
        secretEnc: encryptSecret(secret),
        enabled: false,
        backupCodes: rawBackups.map((c) => sha256(c)),
      },
      create: {
        userId,
        secretEnc: encryptSecret(secret),
        enabled: false,
        backupCodes: rawBackups.map((c) => sha256(c)),
      },
    });

    return { secret, qrCodeDataUrl, backupCodes: rawBackups };
  }

  async verifyMfaSetup(userId: string, code: string) {
    const setting = await this.prisma.mfaSetting.findUnique({ where: { userId } });
    if (!setting) throw new BadRequestException('MFA setup not initiated');
    const secret = decryptSecret(setting.secretEnc);
    if (!authenticator.check(code.trim(), secret)) {
      throw new BadRequestException('Invalid authenticator code');
    }
    await this.prisma.mfaSetting.update({
      where: { id: setting.id },
      data: { enabled: true, verifiedAt: new Date() },
    });
    return { mfaEnabled: true };
  }

  async disableMfa(userId: string) {
    await this.prisma.mfaSetting.updateMany({
      where: { userId },
      data: { enabled: false },
    });
    return { mfaEnabled: false };
  }

  async getSessions(userId: string) {
    return this.prisma.session.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, ipAddress: true, userAgent: true, lastSeenAt: true, createdAt: true },
    });
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        emailVerified: true,
        isPlatformAdmin: true,
        profile: true,
        mfaSetting: { select: { enabled: true } },
      },
    });
    const organizations = await this.getUserMemberships(userId);
    return {
      user: user ? { ...user, mfaEnabled: Boolean(user.mfaSetting?.enabled) } : null,
      organizations,
    };
  }

  async getUserMemberships(userId: string) {
    const memberships = await this.prisma.organizationMembership.findMany({
      where: { userId, status: 'ACTIVE', organization: { deletedAt: null } },
      include: {
        organization: {
          include: {
            settings: true,
            subscriptions: { include: { plan: true }, orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
        department: {
          select: { id: true, name: true, code: true, enabledModulesJson: true },
        },
        roleAssignments: {
          include: {
            role: {
              include: { rolePermissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    return memberships.map((m) => {
      const roles = m.roleAssignments.map((ra) => ra.role.code);
      const permissions = Array.from(
        new Set(
          m.roleAssignments.flatMap((ra) =>
            ra.role.rolePermissions.map((rp) => rp.permission.key),
          ),
        ),
      );
      return {
        organizationId: m.organization.id,
        name: m.organization.name,
        slug: m.organization.slug,
        industryCode: m.organization.industryCode,
        currencyCode: m.organization.currencyCode,
        timezone: m.organization.timezone,
        logoUrl: m.organization.logoUrl,
        status: m.organization.status,
        settings: m.organization.settings,
        subscription: m.organization.subscriptions[0] ?? null,
        department: m.department
          ? {
              id: m.department.id,
              name: m.department.name,
              code: m.department.code,
              enabledModulesJson: Array.isArray(m.department.enabledModulesJson)
                ? (m.department.enabledModulesJson as string[])
                : null,
            }
          : null,
        roles,
        permissions,
      };
    });
  }
}

