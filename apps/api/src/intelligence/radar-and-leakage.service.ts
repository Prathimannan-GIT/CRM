import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class RadarAndLeakageService {
  constructor(private readonly prisma: PrismaService) {}

  // Signature Feature 04: Business Friction Radar
  async listFrictionAlerts(tenant: TenantContext) {
    return this.prisma.frictionAlert.findMany({
      where: { organizationId: tenant.organizationId },
      include: { resolutions: true },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async scanFriction(tenant: TenantContext) {
    const orgId = tenant.organizationId;
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400_000);

    const [staleLeads, stagnantOpps, repeatedTickets, overdueTasks, overdueInvoices, pendingDiscounts] =
      await Promise.all([
        this.prisma.lead.findMany({
          where: {
            organizationId: orgId,
            deletedAt: null,
            statusCode: { notIn: ['CONVERTED', 'LOST'] },
            OR: [{ lastContactedAt: null, createdAt: { lte: sevenDaysAgo } }, { lastContactedAt: { lte: sevenDaysAgo } }],
          },
        }),
        this.prisma.opportunity.findMany({
          where: { organizationId: orgId, deletedAt: null, status: 'OPEN', stageEnteredAt: { lte: fourteenDaysAgo } },
        }),
        this.prisma.supportTicket.findMany({
          where: { organizationId: orgId, deletedAt: null, OR: [{ reopenedCount: { gt: 0 } }, { status: 'ESCALATED' }] },
        }),
        this.prisma.task.findMany({
          where: { organizationId: orgId, deletedAt: null, status: { not: 'DONE' }, dueDate: { lt: now } },
        }),
        this.prisma.invoice.findMany({
          where: { organizationId: orgId, status: 'OVERDUE' },
        }),
        this.prisma.discountApproval.findMany({
          where: { organizationId: orgId, status: 'PENDING', createdAt: { lte: new Date(now.getTime() - 2 * 86400_000) } },
        }),
      ]);

    const candidates: Array<{
      category: string;
      severity: string;
      title: string;
      evidenceJson: object;
      estimatedImpact: string;
      recommendedAction: string;
    }> = [];

    if (staleLeads.length > 0) {
      candidates.push({
        category: 'DELAYED_LEAD',
        severity: staleLeads.length >= 5 ? 'HIGH' : 'MEDIUM',
        title: `${staleLeads.length} lead(s) untouched for 7+ days`,
        evidenceJson: { leadIds: staleLeads.map((l) => l.id) },
        estimatedImpact: `${tenant.currencyCode} ${staleLeads.reduce((s, l) => s + Number(l.estimatedValue), 0).toLocaleString()} pipeline at risk`,
        recommendedAction: 'Assign immediate callback follow-up tasks to lead owners.',
      });
    }
    if (stagnantOpps.length > 0) {
      candidates.push({
        category: 'STAGNANT_DEAL',
        severity: 'HIGH',
        title: `${stagnantOpps.length} sales deal(s) stagnant >14 days in stage`,
        evidenceJson: { opportunityIds: stagnantOpps.map((o) => o.id) },
        estimatedImpact: `${tenant.currencyCode} ${stagnantOpps.reduce((s, o) => s + Number(o.value), 0).toLocaleString()} stalled`,
        recommendedAction: 'Conduct deal progression review and schedule executive sponsor touchpoint.',
      });
    }
    if (repeatedTickets.length > 0) {
      candidates.push({
        category: 'REPEATED_COMPLAINT',
        severity: 'CRITICAL',
        title: `${repeatedTickets.length} escalated or reopened support ticket(s)`,
        evidenceJson: { ticketIds: repeatedTickets.map((t) => t.id) },
        estimatedImpact: 'High churn risk & elevated Customer Effort Score',
        recommendedAction: 'Escalate root-cause post-mortem and assign senior technical specialist.',
      });
    }
    if (overdueTasks.length > 0) {
      candidates.push({
        category: 'OVERDUE_TASK',
        severity: 'MEDIUM',
        title: `${overdueTasks.length} overdue operational task(s)`,
        evidenceJson: { taskIds: overdueTasks.map((t) => t.id) },
        estimatedImpact: 'Delayed customer deliverables & SLA risk',
        recommendedAction: 'Rebalance team workload and reprioritize overdue deliverables.',
      });
    }
    if (overdueInvoices.length > 0) {
      candidates.push({
        category: 'OVERDUE_INVOICE',
        severity: 'HIGH',
        title: `${overdueInvoices.length} overdue customer invoice(s)`,
        evidenceJson: { invoiceIds: overdueInvoices.map((i) => i.id) },
        estimatedImpact: `${tenant.currencyCode} ${overdueInvoices.reduce((s, i) => s + Number(i.balanceDue), 0).toLocaleString()} cashflow delay`,
        recommendedAction: 'Trigger finance collection reminder and verify promise-to-pay date.',
      });
    }
    if (pendingDiscounts.length > 0) {
      candidates.push({
        category: 'SLOW_APPROVAL',
        severity: 'MEDIUM',
        title: `${pendingDiscounts.length} discount approval(s) pending >48 hours`,
        evidenceJson: { approvalIds: pendingDiscounts.map((d) => d.id) },
        estimatedImpact: 'Delayed quotation turnaround',
        recommendedAction: 'Route pending quotation approvals to Sales/Finance manager.',
      });
    }

    await this.prisma.frictionAlert.deleteMany({ where: { organizationId: orgId, status: 'OPEN' } });
    const created = [];
    for (const c of candidates) {
      created.push(
        await this.prisma.frictionAlert.create({
          data: { organizationId: orgId, ...c, status: 'OPEN' },
        }),
      );
    }

    return created;
  }

  async resolveFrictionAlert(
    tenant: TenantContext,
    alertId: string,
    dto: { action: 'ACKNOWLEDGED' | 'DISMISSED' | 'TASK_CREATED' | 'RESOLVED'; notes?: string },
  ) {
    const alert = await this.prisma.frictionAlert.findFirst({
      where: { id: alertId, organizationId: tenant.organizationId },
    });
    if (!alert) throw new NotFoundException('Friction alert not found');

    let linkedTaskId: string | null = null;
    if (dto.action === 'TASK_CREATED') {
      const task = await this.prisma.task.create({
        data: {
          organizationId: tenant.organizationId,
          title: `[Friction Fix] ${alert.title}`,
          description: `${alert.recommendedAction}\nImpact: ${alert.estimatedImpact}`,
          priority: alert.severity === 'CRITICAL' || alert.severity === 'HIGH' ? 'HIGH' : 'MEDIUM',
          assignedToUserId: tenant.userId,
          createdByUserId: tenant.userId,
        },
      });
      linkedTaskId = task.id;
    }

    const nextStatus = dto.action === 'DISMISSED' ? 'DISMISSED' : dto.action === 'RESOLVED' ? 'RESOLVED' : 'ACKNOWLEDGED';
    await this.prisma.frictionResolution.create({
      data: {
        alertId: alert.id,
        resolvedById: tenant.userId,
        actionTaken: dto.action,
        linkedTaskId,
        notes: dto.notes,
      },
    });
    return this.prisma.frictionAlert.update({
      where: { id: alert.id },
      data: { status: nextStatus },
      include: { resolutions: true },
    });
  }

  // Signature Feature 11: Revenue Leakage Detector (Read-Only financial exposure analysis)
  async scanRevenueLeakage(tenant: TenantContext) {
    const orgId = tenant.organizationId;
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 86400_000);

    const [overdueInvoices, unbilledTasks, expiringContracts, expiredQuotes, lostOpps] = await Promise.all([
      this.prisma.invoice.findMany({ where: { organizationId: orgId, status: 'OVERDUE' }, include: { customer: { select: { name: true } } } }),
      this.prisma.task.findMany({ where: { organizationId: orgId, deletedAt: null, status: 'DONE', isBilled: false, billableAmount: { gt: 0 } } }),
      this.prisma.contract.findMany({ where: { organizationId: orgId, status: 'ACTIVE', autoRenew: false, endDate: { lte: thirtyDaysLater } }, include: { customer: { select: { name: true } } } }),
      this.prisma.quotation.findMany({ where: { organizationId: orgId, status: 'SENT', validUntil: { lt: now } }, include: { customer: { select: { name: true } } } }),
      this.prisma.opportunity.findMany({ where: { organizationId: orgId, status: 'LOST' }, take: 10 }),
    ]);

    await this.prisma.revenueLeakageAlert.deleteMany({ where: { organizationId: orgId, status: 'OPEN' } });
    const alerts = [];

    for (const inv of overdueInvoices) {
      alerts.push(
        await this.prisma.revenueLeakageAlert.create({
          data: {
            organizationId: orgId,
            leakageType: 'UNPAID_INVOICE',
            entityType: 'Invoice',
            entityId: inv.id,
            title: `Overdue Invoice ${inv.invoiceNumber} (${inv.customer.name})`,
            exposureAmount: inv.balanceDue,
          },
        }),
      );
    }
    for (const t of unbilledTasks) {
      alerts.push(
        await this.prisma.revenueLeakageAlert.create({
          data: {
            organizationId: orgId,
            leakageType: 'UNBILLED_WORK',
            entityType: 'Task',
            entityId: t.id,
            title: `Unbilled Completed Work: ${t.title}`,
            exposureAmount: t.billableAmount,
          },
        }),
      );
    }
    for (const c of expiringContracts) {
      alerts.push(
        await this.prisma.revenueLeakageAlert.create({
          data: {
            organizationId: orgId,
            leakageType: 'EXPIRING_CONTRACT',
            entityType: 'Contract',
            entityId: c.id,
            title: `Expiring Non-Auto-Renew Contract ${c.contractNumber} (${c.customer.name})`,
            exposureAmount: c.value,
          },
        }),
      );
    }
    for (const q of expiredQuotes) {
      alerts.push(
        await this.prisma.revenueLeakageAlert.create({
          data: {
            organizationId: orgId,
            leakageType: 'ABANDONED_QUOTE',
            entityType: 'Quotation',
            entityId: q.id,
            title: `Expired Unconverted Quotation ${q.quotationNumber} (${q.customer.name})`,
            exposureAmount: q.totalAmount,
          },
        }),
      );
    }
    for (const o of lostOpps) {
      alerts.push(
        await this.prisma.revenueLeakageAlert.create({
          data: {
            organizationId: orgId,
            leakageType: 'LOST_OPPORTUNITY',
            entityType: 'Opportunity',
            entityId: o.id,
            title: `Lost Deal Analysis: ${o.title}`,
            exposureAmount: o.value,
          },
        }),
      );
    }

    const totalExposure = alerts.reduce((s, a) => s + Number(a.exposureAmount), 0);
    return { totalExposure, currencyCode: tenant.currencyCode, alerts };
  }

  // Signature Feature 06 & 12: Effort Meter + Relationship Health Index
  async getEffortAndHealthOverview(tenant: TenantContext) {
    const customers = await this.prisma.customer.findMany({
      where: { organizationId: tenant.organizationId, deletedAt: null },
      include: {
        supportTickets: { select: { departmentHops: true, reopenedCount: true, status: true } },
        interactions: { select: { departmentHops: true, repeatedInfoAsk: true } },
        healthScores: { orderBy: { calculatedAt: 'desc' }, take: 1 },
      },
      orderBy: { healthScore: 'asc' },
    });

    const effortCustomers = customers.map((c) => {
      const hops = c.supportTickets.reduce((s, t) => s + t.departmentHops, 0) + c.interactions.reduce((s, i) => s + i.departmentHops, 0);
      const repeats = c.interactions.filter((i) => i.repeatedInfoAsk).length;
      const reopens = c.supportTickets.reduce((s, t) => s + t.reopenedCount, 0);
      const recommendations: string[] = [];
      if (hops >= 2) recommendations.push('Consolidate cross-department handoffs into single point of ownership.');
      if (repeats > 0) recommendations.push('Surface Customer 360 notes before agent replies to eliminate repeated questions.');
      if (reopens > 0) recommendations.push('Add QA verification checklist before closing support tickets.');

      return {
        customerId: c.id,
        name: c.name,
        effortScore: c.effortScore,
        healthScore: c.healthScore,
        healthStatus: c.healthStatus,
        factors: { departmentHops: hops, repeatedInfoRequests: repeats, reopenedTickets: reopens },
        recommendations,
      };
    });

    return {
      summary: {
        healthy: customers.filter((c) => c.healthStatus === 'HEALTHY').length,
        needsAttention: customers.filter((c) => c.healthStatus === 'NEEDS_ATTENTION').length,
        atRisk: customers.filter((c) => c.healthStatus === 'AT_RISK').length,
        averageEffortScore:
          customers.length > 0
            ? Math.round(customers.reduce((s, c) => s + c.effortScore, 0) / customers.length)
            : 0,
      },
      customers: effortCustomers,
    };
  }
}

