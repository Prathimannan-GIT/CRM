import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CRM_SIDEBAR_MODULES,
  INDUSTRY_DNA_PACKS,
  PERMISSIONS,
  SAAS_PLANS,
  SystemRoleCode,
} from '@zara/shared-types';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { AuditService } from '../common/services/audit.service';
import { generateSecureToken, hashPassword } from '../common/security/crypto.util';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
    private readonly audit: AuditService,
  ) {}

  async listForUser(userId: string) {
    const memberships = await this.prisma.organizationMembership.findMany({
      where: { userId, status: 'ACTIVE', organization: { deletedAt: null } },
      include: {
        organization: {
          include: {
            settings: true,
            branches: true,
            departments: true,
            subscriptions: { include: { plan: true }, take: 1, orderBy: { createdAt: 'desc' } },
          },
        },
        roleAssignments: { include: { role: true } },
      },
    });
    return memberships.map((m) => ({
      ...m.organization,
      myRoles: m.roleAssignments.map((r) => r.role.code),
    }));
  }

  async createOrganization(
    userId: string,
    dto: {
      name: string;
      industryCode: string;
      companySize: string;
      country: string;
      timezone: string;
      currencyCode: string;
      departments: string[];
      inviteEmails: Array<{ email: string; roleCode: string }>;
    },
  ) {
    const baseSlug = dto.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'company';
    const slug = `${baseSlug}-${generateSecureToken(3)}`;

    const pack =
      INDUSTRY_DNA_PACKS.find((p) => p.code === dto.industryCode) ||
      INDUSTRY_DNA_PACKS.find((p) => p.code === 'CUSTOM')!;

    await this.ensureSystemBootstrap();

    const ownerRole = await this.prisma.role.findFirst({
      where: { organizationId: null, code: SystemRoleCode.ORGANIZATION_OWNER },
    });
    const proPlan = await this.prisma.subscriptionPlan.findUnique({
      where: { code: 'PROFESSIONAL' },
    });
    const creator = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: dto.name.trim(),
          slug,
          industryCode: pack.code,
          companySize: dto.companySize,
          country: dto.country,
          timezone: dto.timezone,
          currencyCode: dto.currencyCode,
          onboardingCompleted: true,
          settings: {
            create: {
              terminologyJson: pack.terminology,
              enabledModulesJson: pack.enabledModules,
              gstEnabled: dto.country.toLowerCase() === 'india' || dto.currencyCode === 'INR',
            },
          },
        },
      });

      const hq = await tx.organizationBranch.create({
        data: {
          organizationId: org.id,
          name: 'Headquarters',
          code: 'HQ',
          country: dto.country,
          timezone: dto.timezone,
          isHeadquarters: true,
        },
      });

      const createdDepts = [];
      for (const deptName of dto.departments) {
        const code = deptName.toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 24) || 'GENERAL';
        createdDepts.push(
          await tx.department.create({
            data: {
              organizationId: org.id,
              name: deptName,
              code: `${code}_${createdDepts.length + 1}`,
              managerUserId: userId,
            },
          }),
        );
      }

      const membership = await tx.organizationMembership.create({
        data: {
          organizationId: org.id,
          userId,
          branchId: hq.id,
          departmentId: createdDepts[0]?.id ?? null,
          employeeCode: 'EMP-001',
        },
      });

      if (ownerRole) {
        await tx.userRoleAssignment.create({
          data: { membershipId: membership.id, roleId: ownerRole.id },
        });
      }

      if (proPlan) {
        const trialEnd = new Date(Date.now() + 14 * 86400_000);
        await tx.subscription.create({
          data: {
            organizationId: org.id,
            planId: proPlan.id,
            status: 'TRIALING',
            trialEndsAt: trialEnd,
            currentPeriodStart: new Date(),
            currentPeriodEnd: trialEnd,
            sandboxMode: true,
          },
        });
      }

      // Pipeline & Stages from Industry DNA
      const pipeline = await tx.pipeline.create({
        data: { organizationId: org.id, name: `${pack.name} Pipeline`, isDefault: true },
      });
      for (let i = 0; i < pack.pipelineStages.length; i++) {
        const s = pack.pipelineStages[i];
        await tx.pipelineStage.create({
          data: {
            organizationId: org.id,
            pipelineId: pipeline.id,
            name: s.name,
            probability: s.probability,
            sortOrder: i,
            color: s.color,
            isWon: s.probability === 100,
          },
        });
      }

      // Lead statuses & sources
      for (const [idx, code] of ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST'].entries()) {
        await tx.leadStatus.create({
          data: { organizationId: org.id, code, label: code, sortOrder: idx },
        });
      }
      await tx.leadSource.createMany({
        data: [
          { organizationId: org.id, name: 'Website', channel: 'WEB' },
          { organizationId: org.id, name: 'Referral', channel: 'REFERRAL' },
          { organizationId: org.id, name: 'Direct Outreach', channel: 'OUTBOUND' },
        ],
      });

      // Industry module configs & custom fields
      for (const modKey of pack.enabledModules) {
        await tx.industryModuleConfig.create({
          data: { organizationId: org.id, moduleKey: modKey, displayName: modKey.toUpperCase(), isEnabled: true },
        });
      }
      for (const cf of pack.customFields) {
        await tx.customField.create({
          data: {
            organizationId: org.id,
            entityType: cf.entityType,
            key: cf.key,
            label: cf.label,
            fieldType: cf.fieldType,
            optionsJson: cf.options ?? [],
          },
        });
      }

      // Default dashboard layout & widgets
      const layout = await tx.dashboardLayout.create({
        data: { organizationId: org.id, userId, name: `${pack.name} Executive`, isDefault: true },
      });
      for (let i = 0; i < pack.dashboardWidgets.length; i++) {
        const wk = pack.dashboardWidgets[i];
        await tx.dashboardWidget.create({
          data: { layoutId: layout.id, widgetKey: wk, title: wk.replace(/_/g, ' ').toUpperCase(), position: i },
        });
      }

      // Default Workflow from Industry DNA
      await tx.workflow.create({
        data: {
          organizationId: org.id,
          name: pack.defaultWorkflowName,
          isActive: true,
          triggerType: 'RECORD_CREATED',
          entityType: 'LEAD',
          actions: { create: [{ sortOrder: 0, actionType: 'SEND_NOTIFICATION', configJson: { title: 'New Lead Entered Workspace' } }] },
        },
      });

      return org;
    });

    // Send invitations outside transaction (skip creator's own email)
    const creatorEmail = creator?.email?.toLowerCase();
    for (const inv of dto.inviteEmails) {
      if (creatorEmail && inv.email.trim().toLowerCase() === creatorEmail) {
        continue;
      }
      await this.createInvitation(result.id, userId, {
        email: inv.email,
        roleCode: inv.roleCode || SystemRoleCode.EMPLOYEE,
      });
    }

    await this.audit.log({
      organizationId: result.id,
      actorUserId: userId,
      action: 'ORGANIZATION_CREATED',
      entityType: 'Organization',
      entityId: result.id,
      details: { industryCode: pack.code },
    });

    return result;
  }

  /**
   * Ensures global permissions, system roles (ORGANIZATION_OWNER, EMPLOYEE),
   * and the default PROFESSIONAL subscription plan exist even on an unseeded DB.
   */
  private async ensureSystemBootstrap() {
    const [existingOwnerRole, existingEmployeeRole, existingProPlan] = await Promise.all([
      this.prisma.role.findFirst({
        where: { organizationId: null, code: SystemRoleCode.ORGANIZATION_OWNER },
        select: { id: true },
      }),
      this.prisma.role.findFirst({
        where: { organizationId: null, code: SystemRoleCode.EMPLOYEE },
        select: { id: true },
      }),
      this.prisma.subscriptionPlan.findUnique({
        where: { code: 'PROFESSIONAL' },
        select: { id: true },
      }),
    ]);

    if (existingOwnerRole && existingEmployeeRole && existingProPlan) {
      return;
    }

    const allPerms = Object.values(PERMISSIONS);
    for (const key of allPerms) {
      const [mod, action] = key.split(':');
      await this.prisma.permission.upsert({
        where: { key },
        update: {},
        create: {
          key,
          module: mod || 'general',
          description: `Permission to ${action || 'access'} ${mod || 'module'}`,
        },
      });
    }

    const permRows = await this.prisma.permission.findMany();
    const permByKey = new Map(permRows.map((p) => [p.key, p.id]));

    if (!existingOwnerRole) {
      const ownerPermKeys = allPerms.filter(
        (k) => k !== PERMISSIONS.PLATFORM_ADMIN && k !== PERMISSIONS.PORTAL_CUSTOMER && k !== PERMISSIONS.PORTAL_PARTNER,
      );
      const role = await this.prisma.role.create({
        data: {
          organizationId: null,
          name: 'Organization Owner',
          code: SystemRoleCode.ORGANIZATION_OWNER,
          description: 'Full administrative and billing control over the organization.',
          recordScope: 'ALL',
          isSystem: true,
        },
      });
      await this.prisma.rolePermission.createMany({
        data: ownerPermKeys
          .map((k) => permByKey.get(k))
          .filter((id): id is string => Boolean(id))
          .map((permissionId) => ({ roleId: role.id, permissionId })),
        skipDuplicates: true,
      });
    }

    if (!existingEmployeeRole) {
      const empPermKeys = [
        PERMISSIONS.DASHBOARD_VIEW,
        PERMISSIONS.LEADS_VIEW,
        PERMISSIONS.LEADS_CREATE,
        PERMISSIONS.CUSTOMERS_VIEW,
        PERMISSIONS.SALES_VIEW,
        PERMISSIONS.TASKS_VIEW,
        PERMISSIONS.TASKS_MANAGE,
        PERMISSIONS.CALENDAR_VIEW,
        PERMISSIONS.CALENDAR_MANAGE,
        PERMISSIONS.COMMUNICATIONS_VIEW,
        PERMISSIONS.COMMUNICATIONS_SEND,
        PERMISSIONS.DOCUMENTS_VIEW,
        PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.AI_USE,
      ];
      const role = await this.prisma.role.create({
        data: {
          organizationId: null,
          name: 'Employee',
          code: SystemRoleCode.EMPLOYEE,
          description: 'Standard organization employee access.',
          recordScope: 'OWN',
          isSystem: true,
        },
      });
      await this.prisma.rolePermission.createMany({
        data: empPermKeys
          .map((k) => permByKey.get(k))
          .filter((id): id is string => Boolean(id))
          .map((permissionId) => ({ roleId: role.id, permissionId })),
        skipDuplicates: true,
      });
    }

    if (!existingProPlan) {
      const proDef = SAAS_PLANS.find((p) => p.code === 'PROFESSIONAL') || SAAS_PLANS[2];
      await this.prisma.subscriptionPlan.upsert({
        where: { code: proDef.code },
        update: {},
        create: {
          code: proDef.code,
          name: proDef.name,
          description: proDef.description,
          monthlyPriceCents: 9900,
          annualPriceCents: 99000,
          maxUsers: proDef.maxUsers,
          maxLeads: proDef.maxLeads,
          maxAiTokensMonthly: proDef.maxAiTokensMonthly,
        },
      });
    }
  }

  async getOrganization(organizationId: string, userId: string) {
    const membership = await this.prisma.organizationMembership.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!membership || membership.status !== 'ACTIVE') {
      throw new ForbiddenException('Not a member of this organization');
    }
    return this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        settings: true,
        branches: true,
        departments: true,
        subscriptions: { include: { plan: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  async updateOrganization(
    organizationId: string,
    actorUserId: string,
    data: { name?: string; country?: string; timezone?: string; currencyCode?: string; gstEnabled?: boolean; taxRegistrationNo?: string; logoUrl?: string },
  ) {
    const updated = await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.country ? { country: data.country } : {}),
        ...(data.timezone ? { timezone: data.timezone } : {}),
        ...(data.currencyCode ? { currencyCode: data.currencyCode } : {}),
        ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
      },
    });

    if (data.gstEnabled !== undefined || data.taxRegistrationNo !== undefined) {
      await this.prisma.organizationSetting.updateMany({
        where: { organizationId },
        data: {
          ...(data.gstEnabled !== undefined ? { gstEnabled: data.gstEnabled } : {}),
          ...(data.taxRegistrationNo !== undefined ? { taxRegistrationNo: data.taxRegistrationNo } : {}),
        },
      });
    }

    await this.audit.log({
      organizationId,
      actorUserId,
      action: 'ORGANIZATION_UPDATED',
      entityType: 'Organization',
      entityId: organizationId,
    });
    return updated;
  }

  async listMembers(organizationId: string) {
    return this.prisma.organizationMembership.findMany({
      where: { organizationId },
      include: {
        user: { select: { id: true, email: true, fullName: true, status: true, lastLoginAt: true, profile: true } },
        branch: true,
        department: true,
        roleAssignments: { include: { role: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async listInvitations(organizationId: string) {
    return this.prisma.invitation.findMany({
      where: { organizationId },
      include: { role: { select: { name: true, code: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async createInvitation(
    organizationId: string,
    invitedByUserId: string,
    dto: { email: string; roleCode?: string; roleId?: string; departmentId?: string; branchId?: string },
  ) {
    let roleId = dto.roleId;
    if (!roleId) {
      const role = await this.prisma.role.findFirst({
        where: {
          code: dto.roleCode || SystemRoleCode.EMPLOYEE,
          OR: [{ organizationId }, { organizationId: null }],
        },
        orderBy: { organizationId: 'desc' },
      });
      if (!role) throw new BadRequestException('Invalid role specified');
      roleId = role.id;
    }

    const token = generateSecureToken(24);
    const invitation = await this.prisma.invitation.create({
      data: {
        organizationId,
        email: dto.email.trim().toLowerCase(),
        roleId,
        departmentId: dto.departmentId || null,
        branchId: dto.branchId || null,
        invitedByUserId,
        token,
        expiresAt: new Date(Date.now() + 7 * 86400_000),
      },
      include: { role: true },
    });

    await this.queueService.enqueueJob({
      organizationId,
      queueName: 'notifications',
      jobName: 'send_email',
      payload: {
        to: invitation.email,
        subject: 'You are invited to join a ZARA CRM workspace',
        html: `<p>Accept your workspace invitation using token: <b>${token}</b></p>`,
      },
    });

    return invitation;
  }

  async createDirectMember(
    organizationId: string,
    actorUserId: string,
    dto: {
      fullName: string;
      email: string;
      password?: string;
      roleId?: string;
      roleCode?: string;
      departmentId?: string;
      branchId?: string;
      sendWelcomeEmail?: boolean;
    },
  ) {
    const email = dto.email?.trim().toLowerCase();
    const fullName = dto.fullName?.trim();
    if (!email || !email.includes('@')) {
      throw new BadRequestException('A valid email address is required');
    }

    const role = await this.prisma.role.findFirst({
      where: {
        OR: [{ organizationId }, { organizationId: null }],
        ...(dto.roleId ? { id: dto.roleId } : { code: dto.roleCode || SystemRoleCode.EMPLOYEE }),
      },
      orderBy: { organizationId: 'desc' },
    });
    if (!role || role.code === SystemRoleCode.PLATFORM_SUPER_ADMIN) {
      throw new BadRequestException('Invalid role specified for workspace member');
    }

    const [org, sub, activeCount, existingUser] = await Promise.all([
      this.prisma.organization.findUnique({ where: { id: organizationId }, select: { id: true, name: true } }),
      this.prisma.subscription.findFirst({
        where: { organizationId },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.organizationMembership.count({ where: { organizationId, status: 'ACTIVE' } }),
      this.prisma.user.findUnique({ where: { email } }),
    ]);

    if (!org) throw new NotFoundException('Organization not found');
    if (sub?.plan?.maxUsers && activeCount >= sub.plan.maxUsers) {
      throw new BadRequestException(
        `Active user limit (${sub.plan.maxUsers}) reached for your current ${sub.plan.name} plan.`,
      );
    }

    if (existingUser) {
      const alreadyMember = await this.prisma.organizationMembership.findUnique({
        where: { organizationId_userId: { organizationId, userId: existingUser.id } },
      });
      if (alreadyMember) {
        throw new BadRequestException('This user is already a member of your organization');
      }
    } else {
      if (!fullName || fullName.length < 2) {
        throw new BadRequestException('Full name (at least 2 characters) is required for a new user');
      }
      if (!dto.password || dto.password.length < 8) {
        throw new BadRequestException('Initial password must be at least 8 characters long');
      }
    }

    const passwordHash = existingUser ? null : await hashPassword(dto.password!);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = existingUser
        ? existingUser
        : await tx.user.create({
            data: {
              email,
              fullName,
              passwordHash: passwordHash!,
              emailVerified: true,
              status: 'ACTIVE',
              profile: { create: {} },
            },
          });

      const membership = await tx.organizationMembership.create({
        data: {
          organizationId,
          userId: user.id,
          branchId: dto.branchId || null,
          departmentId: dto.departmentId || null,
          status: 'ACTIVE',
        },
      });

      await tx.userRoleAssignment.create({
        data: { membershipId: membership.id, roleId: role.id },
      });

      if (role.code === SystemRoleCode.EXTERNAL_CUSTOMER) {
        await tx.customer.updateMany({
          where: { organizationId, email, portalUserId: null, deletedAt: null },
          data: { portalUserId: user.id },
        });
      }

      return { user, membership, createdNewUser: !existingUser };
    });

    await this.audit.log({
      organizationId,
      actorUserId,
      action: created.createdNewUser ? 'ORG_USER_CREATED' : 'ORG_EXISTING_USER_ADDED',
      entityType: 'OrganizationMembership',
      entityId: created.membership.id,
      details: { email, roleCode: role.code },
    });

    let mailStatus = 'SKIPPED';
    if (dto.sendWelcomeEmail !== false) {
      const mailRes = await this.queueService.deliverEmail(
        email,
        `Your ZYRA CRM account for ${org.name} is ready`,
        `<p>Hello ${created.user.fullName},</p><p>An administrator has provisioned your ZYRA CRM workspace access for <strong>${org.name}</strong> with the <strong>${role.name}</strong> role.</p><p>You can sign in directly with your email <strong>${email}</strong>${created.createdNewUser ? ' and the initial password shared by your administrator' : ' using your existing ZYRA CRM password'}.</p>`,
        {
          organizationId,
          throwOnError: false,
          recordLog: true,
          source: 'org_member_created',
        },
      );
      mailStatus = mailRes.status;
    }

    return {
      membershipId: created.membership.id,
      userId: created.user.id,
      email: created.user.email,
      fullName: created.user.fullName,
      role: role.name,
      createdNewUser: created.createdNewUser,
      mailStatus,
    };
  }

  async acceptInvitation(userId: string, token: string) {
    const inv = await this.prisma.invitation.findUnique({ where: { token } });
    if (!inv || inv.status !== 'PENDING' || inv.expiresAt < new Date()) {
      throw new NotFoundException('Invitation invalid or expired');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.email.toLowerCase() !== inv.email.toLowerCase()) {
      throw new ForbiddenException('Invitation email does not match signed-in account');
    }

    const membership = await this.prisma.$transaction(async (tx) => {
      const mem = await tx.organizationMembership.upsert({
        where: { organizationId_userId: { organizationId: inv.organizationId, userId } },
        update: { status: 'ACTIVE', branchId: inv.branchId, departmentId: inv.departmentId },
        create: {
          organizationId: inv.organizationId,
          userId,
          branchId: inv.branchId,
          departmentId: inv.departmentId,
          status: 'ACTIVE',
        },
      });
      await tx.userRoleAssignment.upsert({
        where: { membershipId_roleId: { membershipId: mem.id, roleId: inv.roleId } },
        update: {},
        create: { membershipId: mem.id, roleId: inv.roleId },
      });
      await tx.invitation.update({
        where: { id: inv.id },
        data: { status: 'ACCEPTED', acceptedAt: new Date() },
      });
      return mem;
    });

    return membership;
  }

  async createBranch(organizationId: string, dto: { name: string; code: string; city?: string; country?: string }) {
    return this.prisma.organizationBranch.create({
      data: { organizationId, name: dto.name, code: dto.code.toUpperCase(), city: dto.city, country: dto.country },
    });
  }

  private normalizeDepartmentModules(modules?: string[] | null): string[] | null {
    if (modules === null || modules === undefined || !Array.isArray(modules)) {
      return null;
    }
    const allowed = new Set<string>(CRM_SIDEBAR_MODULES.map((m) => m.key));
    return Array.from(new Set(modules.filter((key): key is string => typeof key === 'string' && allowed.has(key))));
  }

  async createDepartment(
    organizationId: string,
    dto: { name: string; code: string; description?: string; enabledModules?: string[] | null },
  ) {
    const normalized = this.normalizeDepartmentModules(dto.enabledModules);
    return this.prisma.department.create({
      data: {
        organizationId,
        name: dto.name.trim(),
        code: dto.code.trim().toUpperCase(),
        description: dto.description,
        enabledModulesJson: normalized ? normalized : Prisma.DbNull,
      },
    });
  }

  async updateDepartment(
    organizationId: string,
    actorUserId: string,
    departmentId: string,
    dto: { name?: string; description?: string; enabledModules?: string[] | null },
  ) {
    const dept = await this.prisma.department.findFirst({
      where: { id: departmentId, organizationId },
    });
    if (!dept) {
      throw new NotFoundException('Department not found');
    }

    const data: Prisma.DepartmentUpdateInput = {};
    if (dto.name?.trim()) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.enabledModules !== undefined) {
      const normalized = this.normalizeDepartmentModules(dto.enabledModules);
      data.enabledModulesJson = normalized ? normalized : Prisma.DbNull;
    }

    const updated = await this.prisma.department.update({
      where: { id: departmentId },
      data,
    });

    await this.audit.log({
      organizationId,
      actorUserId,
      action: 'DEPARTMENT_MODULES_UPDATED',
      entityType: 'Department',
      entityId: departmentId,
      afterJson: {
        name: updated.name,
        enabledModulesJson: updated.enabledModulesJson,
      },
    });

    return updated;
  }

  async listRolesAndPermissions(organizationId: string) {
    const [roles, permissions] = await Promise.all([
      this.prisma.role.findMany({
        where: { OR: [{ organizationId }, { organizationId: null }] },
        include: { rolePermissions: { include: { permission: true } } },
        orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      }),
      this.prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { key: 'asc' }] }),
    ]);
    return { roles, permissions };
  }

  async createCustomRole(
    organizationId: string,
    actorUserId: string,
    dto: { name: string; description?: string; recordScope: string; permissionKeys: string[] },
  ) {
    const code = `CUSTOM_${dto.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
    const perms = await this.prisma.permission.findMany({
      where: { key: { in: dto.permissionKeys } },
    });
    const role = await this.prisma.role.create({
      data: {
        organizationId,
        code,
        name: dto.name,
        description: dto.description,
        isSystem: false,
        recordScope: dto.recordScope || 'DEPARTMENT',
        rolePermissions: {
          create: perms.map((p) => ({ permissionId: p.id })),
        },
      },
      include: { rolePermissions: { include: { permission: true } } },
    });
    await this.audit.log({
      organizationId,
      actorUserId,
      action: 'CUSTOM_ROLE_CREATED',
      entityType: 'Role',
      entityId: role.id,
    });
    return role;
  }

  async assignMemberRole(organizationId: string, membershipId: string, roleId: string) {
    const mem = await this.prisma.organizationMembership.findFirst({
      where: { id: membershipId, organizationId },
    });
    if (!mem) throw new NotFoundException('Organization member not found');

    await this.prisma.userRoleAssignment.deleteMany({ where: { membershipId } });
    return this.prisma.userRoleAssignment.create({
      data: { membershipId, roleId },
      include: { role: true },
    });
  }

  async assignMemberDepartment(
    organizationId: string,
    actorUserId: string,
    membershipId: string,
    departmentId: string | null,
  ) {
    const mem = await this.prisma.organizationMembership.findFirst({
      where: { id: membershipId, organizationId },
    });
    if (!mem) throw new NotFoundException('Organization member not found');

    const cleanDeptId = departmentId?.trim() || null;
    if (cleanDeptId) {
      const dept = await this.prisma.department.findFirst({
        where: { id: cleanDeptId, organizationId },
      });
      if (!dept) throw new BadRequestException('Selected department does not belong to this organization');
    }

    const updated = await this.prisma.organizationMembership.update({
      where: { id: membershipId },
      data: { departmentId: cleanDeptId },
      include: { department: true },
    });

    await this.audit.log({
      organizationId,
      actorUserId,
      action: 'MEMBER_DEPARTMENT_UPDATED',
      entityType: 'OrganizationMembership',
      entityId: membershipId,
      afterJson: { departmentId: cleanDeptId },
    });

    return updated;
  }

  async grantSupportAccess(organizationId: string, grantedByUserId: string, purpose: string, hours = 24) {
    return this.prisma.supportAccessGrant.create({
      data: {
        organizationId,
        grantedByUserId,
        purpose,
        expiresAt: new Date(Date.now() + hours * 3600_000),
      },
    });
  }

  async getAuditLogs(organizationId: string) {
    return this.prisma.auditLog.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
}

