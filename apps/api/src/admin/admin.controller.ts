import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PlatformAdminOnly } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { encryptSecret } from '../common/security/crypto.util';

@ApiTags('Platform Super Admin')
@ApiBearerAuth()
@PlatformAdminOnly()
@Controller('admin')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  @Get('overview')
  async overview() {
    const [
      totalOrgs,
      activeOrgs,
      suspendedOrgs,
      totalUsers,
      activeSubs,
      trialSubs,
      cancelledSubs,
      aiUsage,
      apiUsage,
      subsWithPlans,
      organizations,
      featureFlags,
      plans,
      recentAudit,
    ] = await Promise.all([
      this.prisma.organization.count({ where: { deletedAt: null } }),
      this.prisma.organization.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      this.prisma.organization.count({ where: { status: 'SUSPENDED', deletedAt: null } }),
      this.prisma.user.count(),
      this.prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      this.prisma.subscription.count({ where: { status: 'TRIALING' } }),
      this.prisma.subscription.count({ where: { cancelAtPeriodEnd: true } }),
      this.prisma.aiUsageLog.aggregate({ _sum: { promptTokens: true, completionTokens: true }, _count: true }),
      this.prisma.usageRecord.aggregate({ where: { metricKey: 'API_CALLS' }, _sum: { quantity: true } }),
      this.prisma.subscription.findMany({ where: { status: 'ACTIVE' }, include: { plan: true } }),
      this.prisma.organization.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          slug: true,
          industryCode: true,
          status: true,
          country: true,
          createdAt: true,
          _count: { select: { memberships: true } },
          subscriptions: { include: { plan: { select: { name: true, code: true } } }, take: 1, orderBy: { createdAt: 'desc' } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.platformFeatureFlag.findMany({ orderBy: { key: 'asc' } }),
      this.prisma.subscriptionPlan.findMany({ include: { features: true }, orderBy: { monthlyPriceCents: 'asc' } }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
    ]);

    const mrrCents = subsWithPlans.reduce((sum, s) => {
      return sum + (s.billingCycle === 'ANNUAL' ? Math.round(s.plan.annualPriceCents / 12) : s.plan.monthlyPriceCents);
    }, 0);

    return {
      message: 'Platform overview retrieved (tenant business content isolated)',
      data: {
        metrics: {
          totalOrganizations: totalOrgs,
          activeOrganizations: activeOrgs,
          suspendedOrganizations: suspendedOrgs,
          totalUsers,
          activeSubscriptions: activeSubs,
          trialSubscriptions: trialSubs,
          cancelledSubscriptions: cancelledSubs,
          mrrUsd: Number((mrrCents / 100).toFixed(2)),
          aiRequestsCount: aiUsage._count,
          aiTotalTokens: (aiUsage._sum.promptTokens || 0) + (aiUsage._sum.completionTokens || 0),
          apiCallsTotal: apiUsage._sum.quantity || 0,
        },
        organizations,
        featureFlags,
        plans,
        recentAudit,
      },
    };
  }

  @Patch('organizations/:id/status')
  async updateOrgStatus(@Param('id') id: string, @Body('status') status: 'ACTIVE' | 'SUSPENDED') {
    const data = await this.prisma.organization.update({ where: { id }, data: { status } });
    return { message: `Organization status updated to ${status}`, data };
  }

  @Patch('feature-flags/:key')
  async toggleFlag(@Param('key') key: string, @Body('enabled') enabled: boolean) {
    const data = await this.prisma.platformFeatureFlag.update({ where: { key }, data: { enabled: Boolean(enabled) } });
    return { message: 'Feature flag updated', data };
  }

  @Patch('plans/:id')
  async updatePlan(
    @Param('id') id: string,
    @Body() body: { monthlyPriceCents?: number; maxUsers?: number; maxLeads?: number; maxAiTokensMonthly?: number },
  ) {
    const data = await this.prisma.subscriptionPlan.update({ where: { id }, data: body });
    return { message: 'Subscription plan updated', data };
  }

  @Get('users')
  async listUsers() {
    const data = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        emailVerified: true,
        isPlatformAdmin: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { memberships: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { message: 'Platform users retrieved', data };
  }

  @Patch('users/:id/status')
  async updateUserStatus(@Param('id') id: string, @Body('status') status: 'ACTIVE' | 'SUSPENDED') {
    const data = await this.prisma.user.update({
      where: { id },
      data: { status },
      select: { id: true, email: true, status: true },
    });
    return { message: `User status updated to ${status}`, data };
  }

  @Get('smtp')
  async getPlatformSmtp() {
    const row = await this.prisma.platformConfig.findUnique({ where: { key: 'SMTP' } }).catch(() => null);
    const resolved = await this.queueService.resolveSmtpConfig();
    const cfg = (row?.valueJson || {}) as Record<string, unknown>;
    return {
      message: 'Platform SMTP configuration retrieved',
      data: {
        configured: Boolean(resolved),
        source: resolved?.source || null,
        transport: (cfg.transport as 'SMTP' | 'BREVO_API' | 'RESEND_API') || resolved?.transport || 'SMTP',
        host: (cfg.host as string) || resolved?.host || '',
        port: Number(cfg.port || resolved?.port || 587),
        secure: cfg.secure !== undefined ? Boolean(cfg.secure) : Boolean(resolved?.secure),
        user: (cfg.user as string) || resolved?.user || '',
        fromEmail: (cfg.fromEmail as string) || resolved?.from || '',
        hasPassword: Boolean(row?.secretEnc || resolved?.pass),
      },
    };
  }

  @Post('smtp')
  async savePlatformSmtp(
    @Body()
    body: {
      transport?: 'SMTP' | 'BREVO_API' | 'RESEND_API';
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromEmail?: string;
    },
  ) {
    const existing = await this.prisma.platformConfig.findUnique({ where: { key: 'SMTP' } }).catch(() => null);
    const secretEnc = body.pass?.trim() ? encryptSecret(body.pass.trim()) : existing?.secretEnc ?? null;
    const transport = body.transport || (body.host?.trim() === 'api.brevo.com' ? 'BREVO_API' : body.host?.trim() === 'api.resend.com' ? 'RESEND_API' : 'SMTP');
    const host =
      body.host?.trim() ||
      (transport === 'BREVO_API' ? 'api.brevo.com' : transport === 'RESEND_API' ? 'api.resend.com' : '');
    const valueJson = {
      transport,
      host,
      port: transport === 'SMTP' ? Number(body.port || 587) : 443,
      secure: transport === 'SMTP' ? Boolean(body.secure) || Number(body.port) === 465 : true,
      user: body.user?.trim() || '',
      fromEmail: body.fromEmail?.trim() || body.user?.trim() || '',
    };
    const data = await this.prisma.platformConfig.upsert({
      where: { key: 'SMTP' },
      update: { valueJson, secretEnc },
      create: { key: 'SMTP', valueJson, secretEnc },
    });
    return { message: 'Platform Mail relay saved (used for registration, password resets & org fallback)', data: { key: data.key } };
  }

  @Post('smtp/test')
  async testPlatformSmtp(
    @Body()
    body: {
      toEmail: string;
      transport?: 'SMTP' | 'BREVO_API' | 'RESEND_API';
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromEmail?: string;
    },
  ) {
    const hasExplicit = Boolean(body.host?.trim() || body.transport);
    const data = await this.queueService.deliverEmail(
      body.toEmail,
      'Zyra CRM Platform — Live Email Relay Verification Test',
      `<p>Your Zyra CRM Platform mail relay succeeded at ${new Date().toISOString()}.</p><p>Signup verification, password reset links, and default CRM emails are ready.</p>`,
      {
        explicitConfig: hasExplicit
          ? {
              transport: body.transport,
              host: body.host?.trim(),
              port: body.port,
              secure: body.secure,
              user: body.user,
              pass: body.pass,
              fromEmail: body.fromEmail,
            }
          : undefined,
        throwOnError: false,
        recordLog: true,
        source: 'platform_smtp_test',
      },
    );
    return {
      message: data.status === 'SENT' ? 'Platform test email sent successfully' : data.error || 'Platform email test failed',
      data,
    };
  }

  @Get('mail-logs')
  async listPlatformMailLogs() {
    const jobs = await this.prisma.scheduledJob.findMany({
      where: { jobName: 'send_email' },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return {
      message: 'Platform email dispatch logs retrieved',
      data: jobs.map((j) => {
        const p = (j.payload || {}) as Record<string, unknown>;
        return {
          id: j.id,
          to: String(p.to || ''),
          subject: String(p.subject || ''),
          status: j.status,
          error: j.lastError,
          createdAt: j.createdAt,
          completedAt: j.completedAt,
        };
      }),
    };
  }
}

