import { BadRequestException, Controller, Get, Post, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, Public, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';

@ApiTags('SaaS Subscriptions & Billing')
@Controller('subscriptions')
export class BillingController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Public()
  @Get('plans')
  async plans() {
    const data = await this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      include: { features: true },
      orderBy: { monthlyPriceCents: 'asc' },
    });
    return { message: 'Subscription plans retrieved', data };
  }

  @ApiBearerAuth()
  @Get('current')
  @RequirePermissions(PERMISSIONS.DASHBOARD_VIEW)
  async current(@CurrentTenant() tenant: TenantContext) {
    const [subscription, billingRecords, usageRecords, userCount, leadCount] = await Promise.all([
      this.prisma.subscription.findFirst({
        where: { organizationId: tenant.organizationId },
        include: { plan: { include: { features: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.billingRecord.findMany({
        where: { organizationId: tenant.organizationId },
        orderBy: { recordedAt: 'desc' },
      }),
      this.prisma.usageRecord.findMany({ where: { organizationId: tenant.organizationId } }),
      this.prisma.organizationMembership.count({ where: { organizationId: tenant.organizationId, status: 'ACTIVE' } }),
      this.prisma.lead.count({ where: { organizationId: tenant.organizationId, deletedAt: null } }),
    ]);

    return {
      message: 'Current subscription retrieved',
      data: {
        subscription,
        billingRecords,
        usageRecords,
        liveCounts: { users: userCount, leads: leadCount },
        paymentGatewayNote: process.env.STRIPE_SECRET_KEY
          ? 'Live payment gateway connected'
          : 'Sandbox billing mode active (no live payment gateway credentials configured)',
      },
    };
  }

  @ApiBearerAuth()
  @Post('change-plan')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  async changePlan(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { planCode: string; billingCycle?: 'MONTHLY' | 'ANNUAL' },
  ) {
    const plan = await this.prisma.subscriptionPlan.findUnique({ where: { code: body.planCode } });
    if (!plan) throw new BadRequestException('Invalid subscription plan code');

    const cycle = body.billingCycle || 'MONTHLY';
    const amountCents = cycle === 'ANNUAL' ? plan.annualPriceCents : plan.monthlyPriceCents;
    const periodEnd = new Date(Date.now() + (cycle === 'ANNUAL' ? 365 : 30) * 86400_000);

    const existing = await this.prisma.subscription.findFirst({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });

    const sub = existing
      ? await this.prisma.subscription.update({
          where: { id: existing.id },
          data: { planId: plan.id, billingCycle: cycle, status: 'ACTIVE', cancelAtPeriodEnd: false, currentPeriodEnd: periodEnd },
          include: { plan: true },
        })
      : await this.prisma.subscription.create({
          data: { organizationId: tenant.organizationId, planId: plan.id, billingCycle: cycle, status: 'ACTIVE', currentPeriodEnd: periodEnd, sandboxMode: true },
          include: { plan: true },
        });

    await this.prisma.billingRecord.create({
      data: {
        subscriptionId: sub.id,
        organizationId: tenant.organizationId,
        amountCents,
        status: process.env.STRIPE_SECRET_KEY ? 'PAID' : 'SANDBOX_PAID',
        description: `Plan change to ${plan.name} (${cycle})`,
      },
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'SUBSCRIPTION_PLAN_CHANGED',
      entityType: 'Subscription',
      entityId: sub.id,
      details: { planCode: plan.code, cycle },
    });

    return { message: `Subscribed to ${plan.name} (Sandbox Mode)`, data: sub };
  }

  @ApiBearerAuth()
  @Post('cancel')
  @RequirePermissions(PERMISSIONS.BILLING_MANAGE)
  async cancel(@CurrentTenant() tenant: TenantContext) {
    const existing = await this.prisma.subscription.findFirst({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });
    if (!existing) throw new BadRequestException('No active subscription found');
    const updated = await this.prisma.subscription.update({
      where: { id: existing.id },
      data: { cancelAtPeriodEnd: true },
    });
    return { message: 'Subscription scheduled for cancellation at period end', data: updated };
  }
}

