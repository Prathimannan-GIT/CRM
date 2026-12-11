import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(
    tenant: TenantContext,
    query: { startDate?: string; endDate?: string; departmentId?: string; branchId?: string },
  ) {
    const orgId = tenant.organizationId;
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const rangeStart = query.startDate ? new Date(query.startDate) : undefined;
    const rangeEnd = query.endDate ? new Date(query.endDate) : undefined;
    const dateFilter =
      rangeStart || rangeEnd
        ? {
            ...(rangeStart ? { gte: rangeStart } : {}),
            ...(rangeEnd ? { lte: rangeEnd } : {}),
          }
        : undefined;

    const deptBranchFilter = {
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
    };

    const leadScope = { ...buildRecordScopeFilter(tenant, 'assignedToUserId'), ...deptBranchFilter, deletedAt: null };
    const custScope = { ...buildRecordScopeFilter(tenant, 'ownerUserId'), ...deptBranchFilter, deletedAt: null };
    const oppScope = { ...buildRecordScopeFilter(tenant, 'assignedToUserId'), ...deptBranchFilter, deletedAt: null };
    const taskScope = { ...buildRecordScopeFilter(tenant, 'assignedToUserId'), ...(query.departmentId ? { departmentId: query.departmentId } : {}), deletedAt: null };

    const [
      paidInvoicesAll,
      paidInvoicesMonth,
      openOpps,
      totalCustomers,
      atRiskCustomers,
      newLeads,
      convertedLeads,
      totalLeads,
      pendingTasks,
      overdueTasks,
      completedTasks,
      outstandingInvoices,
      upcomingAppointments,
      recentLeads,
      recentPayments,
      recentTickets,
      monthlyRevenueRaw,
    ] = await Promise.all([
      this.prisma.invoice.aggregate({
        where: { organizationId: orgId, status: { in: ['PAID', 'PARTIAL'] }, ...(dateFilter ? { issueDate: dateFilter } : {}) },
        _sum: { paidAmount: true },
      }),
      this.prisma.invoice.aggregate({
        where: { organizationId: orgId, status: { in: ['PAID', 'PARTIAL'] }, issueDate: { gte: startOfMonth } },
        _sum: { paidAmount: true },
      }),
      this.prisma.opportunity.findMany({
        where: { ...oppScope, status: 'OPEN' },
        select: { value: true, probability: true, stage: { select: { name: true } } },
      }),
      this.prisma.customer.count({ where: custScope }),
      this.prisma.customer.count({ where: { ...custScope, healthStatus: 'AT_RISK' } }),
      this.prisma.lead.count({ where: { ...leadScope, ...(dateFilter ? { createdAt: dateFilter } : { createdAt: { gte: new Date(now.getTime() - 30 * 86400_000) } }) } }),
      this.prisma.lead.count({ where: { ...leadScope, statusCode: 'CONVERTED' } }),
      this.prisma.lead.count({ where: leadScope }),
      this.prisma.task.count({ where: { ...taskScope, status: { in: ['TODO', 'IN_PROGRESS', 'REVIEW'] } } }),
      this.prisma.task.count({ where: { ...taskScope, status: { not: 'DONE' }, dueDate: { lt: now } } }),
      this.prisma.task.count({ where: { ...taskScope, status: 'DONE' } }),
      this.prisma.invoice.aggregate({
        where: { organizationId: orgId, status: { in: ['SENT', 'PARTIAL', 'OVERDUE'] } },
        _sum: { balanceDue: true },
        _count: true,
      }),
      this.prisma.appointment.findMany({
        where: { organizationId: orgId, startTime: { gte: now } },
        orderBy: { startTime: 'asc' },
        take: 5,
        include: { customer: { select: { id: true, name: true } } },
      }),
      this.prisma.lead.findMany({
        where: leadScope,
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, firstName: true, lastName: true, companyName: true, statusCode: true, createdAt: true },
      }),
      this.prisma.payment.findMany({
        where: { organizationId: orgId },
        orderBy: { paidAt: 'desc' },
        take: 4,
        include: { customer: { select: { name: true } } },
      }),
      this.prisma.supportTicket.findMany({
        where: { organizationId: orgId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 4,
        select: { id: true, ticketNumber: true, subject: true, status: true, priorityLevel: true, createdAt: true },
      }),
      this.prisma.invoice.findMany({
        where: { organizationId: orgId },
        select: { issueDate: true, totalAmount: true, paidAmount: true },
        orderBy: { issueDate: 'asc' },
      }),
    ]);

    const pipelineValue = openOpps.reduce((acc, o) => acc + Number(o.value), 0);
    const weightedPipelineValue = openOpps.reduce((acc, o) => acc + (Number(o.value) * o.probability) / 100, 0);
    const conversionPercentage = totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(1)) : 0;
    const customerRetention = totalCustomers > 0 ? Number((((totalCustomers - atRiskCustomers) / totalCustomers) * 100).toFixed(1)) : 100;
    const totalTasksAll = pendingTasks + completedTasks;
    const employeeProductivity = totalTasksAll > 0 ? Number(((completedTasks / totalTasksAll) * 100).toFixed(1)) : 100;

    // Group real invoices by YYYY-MM for revenue trend chart
    const monthBuckets = new Map<string, { month: string; billed: number; collected: number }>();
    for (const inv of monthlyRevenueRaw) {
      const m = inv.issueDate.toISOString().slice(0, 7);
      const curr = monthBuckets.get(m) || { month: m, billed: 0, collected: 0 };
      curr.billed += Number(inv.totalAmount);
      curr.collected += Number(inv.paidAmount);
      monthBuckets.set(m, curr);
    }

    // Pipeline stage breakdown from real open deals
    const stageMap = new Map<string, { stage: string; value: number; count: number }>();
    for (const opp of openOpps) {
      const sName = opp.stage?.name || 'Unstaged';
      const entry = stageMap.get(sName) || { stage: sName, value: 0, count: 0 };
      entry.value += Number(opp.value);
      entry.count += 1;
      stageMap.set(sName, entry);
    }

    const recentActivities = [
      ...recentLeads.map((l) => ({
        id: `lead-${l.id}`,
        type: 'LEAD',
        title: `Lead: ${l.firstName} ${l.lastName}`.trim(),
        subtitle: l.companyName || l.statusCode,
        timestamp: l.createdAt,
      })),
      ...recentPayments.map((p) => ({
        id: `pay-${p.id}`,
        type: 'PAYMENT',
        title: `Payment ${p.paymentNumber} (${Number(p.amount).toLocaleString()})`,
        subtitle: p.customer.name,
        timestamp: p.paidAt,
      })),
      ...recentTickets.map((t) => ({
        id: `tkt-${t.id}`,
        type: 'TICKET',
        title: `${t.ticketNumber}: ${t.subject}`,
        subtitle: `${t.priorityLevel} · ${t.status}`,
        timestamp: t.createdAt,
      })),
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 8);

    return {
      currencyCode: tenant.currencyCode,
      metrics: {
        totalRevenue: Number(paidInvoicesAll._sum.paidAmount || 0),
        monthlyRevenue: Number(paidInvoicesMonth._sum.paidAmount || 0),
        pipelineValue,
        weightedPipelineValue,
        totalCustomers,
        newLeads,
        convertedLeads,
        conversionPercentage,
        openOpportunities: openOpps.length,
        pendingTasks,
        overdueTasks,
        outstandingInvoicesAmount: Number(outstandingInvoices._sum.balanceDue || 0),
        outstandingInvoicesCount: outstandingInvoices._count,
        customerRetention,
        employeeProductivity,
      },
      charts: {
        revenueTrend: Array.from(monthBuckets.values()),
        pipelineByStage: Array.from(stageMap.values()),
      },
      upcomingAppointments,
      recentActivities,
    };
  }

  async getLayout(tenant: TenantContext) {
    let layout = await this.prisma.dashboardLayout.findUnique({
      where: { organizationId_userId: { organizationId: tenant.organizationId, userId: tenant.userId } },
      include: { widgets: { orderBy: { position: 'asc' } } },
    });

    if (!layout) {
      layout = await this.prisma.dashboardLayout.create({
        data: {
          organizationId: tenant.organizationId,
          userId: tenant.userId,
          name: 'Executive Default',
          widgets: {
            create: [
              { widgetKey: 'kpi_summary', title: 'Core Business KPIs', position: 0, colSpan: 2 },
              { widgetKey: 'revenue_overview', title: 'Revenue Trend', position: 1, colSpan: 1 },
              { widgetKey: 'pipeline_funnel', title: 'Sales Pipeline', position: 2, colSpan: 1 },
              { widgetKey: 'upcoming_appointments', title: 'Upcoming Appointments', position: 3, colSpan: 1 },
              { widgetKey: 'recent_activities', title: 'Recent CRM Activity', position: 4, colSpan: 1 },
            ],
          },
        },
        include: { widgets: { orderBy: { position: 'asc' } } },
      });
    }
    return layout;
  }

  async saveLayout(
    tenant: TenantContext,
    widgets: Array<{ widgetKey: string; title: string; position: number; colSpan?: number; isVisible: boolean }>,
  ) {
    const layout = await this.getLayout(tenant);
    await this.prisma.$transaction(async (tx) => {
      await tx.dashboardWidget.deleteMany({ where: { layoutId: layout.id } });
      await tx.dashboardWidget.createMany({
        data: widgets.map((w, idx) => ({
          layoutId: layout.id,
          widgetKey: w.widgetKey,
          title: w.title,
          position: w.position ?? idx,
          colSpan: w.colSpan ?? 1,
          isVisible: w.isVisible,
        })),
      });
    });
    return this.getLayout(tenant);
  }
}

