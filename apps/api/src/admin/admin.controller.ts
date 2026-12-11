import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PlatformAdminOnly } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';

@ApiTags('Platform Super Admin')
@ApiBearerAuth()
@PlatformAdminOnly()
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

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
}

