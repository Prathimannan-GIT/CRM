import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

export type CustomReportEntity =
  | 'LEADS'
  | 'CUSTOMERS'
  | 'OPPORTUNITIES'
  | 'INVOICES'
  | 'TICKETS'
  | 'TASKS'
  | 'CAMPAIGNS'
  | 'PAYMENTS'
  | 'COMMITMENTS';

export interface ReportFilterQuery {
  startDate?: string;
  endDate?: string;
  departmentId?: string;
  branchId?: string;
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  private buildDateRange(startDate?: string, endDate?: string) {
    if (!startDate && !endDate) return undefined;
    const gte = startDate ? new Date(startDate) : undefined;
    const lte = endDate ? new Date(`${endDate.slice(0, 10)}T23:59:59.999Z`) : undefined;
    return {
      ...(gte && !Number.isNaN(gte.getTime()) ? { gte } : {}),
      ...(lte && !Number.isNaN(lte.getTime()) ? { lte } : {}),
    };
  }

  async getStandardReports(tenant: TenantContext, query: ReportFilterQuery = {}) {
    const orgId = tenant.organizationId;
    const dateRange = this.buildDateRange(query.startDate, query.endDate);
    const deptBranch = {
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.branchId ? { branchId: query.branchId } : {}),
    };
    const now = new Date();

    const [
      leads,
      customers,
      opportunities,
      invoices,
      campaigns,
      forms,
      tickets,
      tasks,
      workflows,
      members,
      departments,
      commitments,
    ] = await Promise.all([
      this.prisma.lead.findMany({
        where: {
          ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
          ...deptBranch,
          deletedAt: null,
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
        include: { source: { select: { name: true } } },
      }),
      this.prisma.customer.findMany({
        where: {
          ...buildRecordScopeFilter(tenant, 'ownerUserId'),
          ...deptBranch,
          deletedAt: null,
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
        orderBy: { lifetimeValue: 'desc' },
      }),
      this.prisma.opportunity.findMany({
        where: {
          ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
          ...deptBranch,
          deletedAt: null,
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
        include: { stage: true, assignedToUser: { select: { fullName: true } } },
      }),
      this.prisma.invoice.findMany({
        where: {
          organizationId: orgId,
          ...(dateRange ? { issueDate: dateRange } : {}),
        },
        include: { customer: { select: { name: true } } },
        orderBy: { issueDate: 'asc' },
      }),
      this.prisma.campaign.findMany({
        where: { organizationId: orgId, ...(dateRange ? { createdAt: dateRange } : {}) },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.marketingForm.findMany({
        where: { organizationId: orgId },
        select: { id: true, name: true, submissions: true },
      }),
      this.prisma.supportTicket.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
      }),
      this.prisma.task.findMany({
        where: {
          ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
          ...(query.departmentId ? { departmentId: query.departmentId } : {}),
          deletedAt: null,
          ...(dateRange ? { createdAt: dateRange } : {}),
        },
      }),
      this.prisma.workflowExecution.findMany({
        where: { organizationId: orgId, ...(dateRange ? { startedAt: dateRange } : {}) },
        include: { workflow: { select: { name: true } } },
        orderBy: { startedAt: 'desc' },
        take: 40,
      }),
      this.prisma.organizationMembership.findMany({
        where: { organizationId: orgId, status: 'ACTIVE' },
        include: { user: { select: { id: true, fullName: true } } },
      }),
      this.prisma.department.findMany({ where: { organizationId: orgId } }),
      this.prisma.customerCommitment.findMany({
        where: { organizationId: orgId, ...(dateRange ? { createdAt: dateRange } : {}) },
        select: { responsibleUserId: true, status: true },
      }),
    ]);

    // Leads by Status & Source
    const leadStatusMap = new Map<string, { status: string; count: number; value: number }>();
    const leadSourceMap = new Map<string, { source: string; count: number }>();
    for (const l of leads) {
      const st = leadStatusMap.get(l.statusCode) || { status: l.statusCode, count: 0, value: 0 };
      st.count += 1;
      st.value += Number(l.estimatedValue || 0);
      leadStatusMap.set(l.statusCode, st);

      const srcName = l.source?.name || 'Direct / Unattributed';
      const sr = leadSourceMap.get(srcName) || { source: srcName, count: 0 };
      sr.count += 1;
      leadSourceMap.set(srcName, sr);
    }

    // Sales by Stage & Rep
    const stageMap = new Map<string, { stage: string; count: number; value: number }>();
    const ownerMap = new Map<string, { name: string; deals: number; won: number; value: number }>();
    for (const o of opportunities) {
      const sName = o.stage?.name || o.status;
      const st = stageMap.get(sName) || { stage: sName, count: 0, value: 0 };
      st.count += 1;
      st.value += Number(o.value);
      stageMap.set(sName, st);

      const ownerName = o.assignedToUser?.fullName || 'Unassigned';
      const ow = ownerMap.get(ownerName) || { name: ownerName, deals: 0, won: 0, value: 0 };
      ow.deals += 1;
      if (o.status === 'WON') ow.won += 1;
      ow.value += Number(o.value);
      ownerMap.set(ownerName, ow);
    }

    const wonDeals = opportunities.filter((o) => o.status === 'WON');
    const lostDeals = opportunities.filter((o) => o.status === 'LOST');
    const openDeals = opportunities.filter((o) => o.status === 'OPEN');
    const closedTotal = wonDeals.length + lostDeals.length;

    // Invoices & Monthly Revenue Trend
    const totalBilled = invoices.reduce((s, i) => s + Number(i.totalAmount), 0);
    const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
    const outstanding = invoices.reduce((s, i) => s + Number(i.balanceDue), 0);
    const taxTotal = invoices.reduce((s, i) => s + Number(i.taxAmount), 0);
    const overdueList = invoices.filter((i) => i.status === 'OVERDUE' || (Number(i.balanceDue) > 0 && i.dueDate < now));

    const monthMap = new Map<string, { month: string; billed: number; collected: number }>();
    for (const inv of invoices) {
      const m = inv.issueDate.toISOString().slice(0, 7);
      const bucket = monthMap.get(m) || { month: m, billed: 0, collected: 0 };
      bucket.billed += Number(inv.totalAmount);
      bucket.collected += Number(inv.paidAmount);
      monthMap.set(m, bucket);
    }

    // Marketing ROI
    const marketingSpend = campaigns.reduce((s, c) => s + Number(c.actualSpend || c.budget), 0);
    const marketingRev = campaigns.reduce((s, c) => s + Number(c.attributedRev), 0);
    const formSubmissions = forms.reduce((s, f) => s + Number(f.submissions || 0), 0);

    // Support Breakdown
    const priorityMap = new Map<string, { priority: string; count: number }>();
    for (const t of tickets) {
      const p = priorityMap.get(t.priorityLevel) || { priority: t.priorityLevel, count: 0 };
      p.count += 1;
      priorityMap.set(t.priorityLevel, p);
    }
    const resolvedTickets = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;

    // Employee & Department Productivity
    const employeeProductivity = members.map((m) => {
      const mTasks = tasks.filter((t) => t.assignedToUserId === m.userId);
      const done = mTasks.filter((t) => t.status === 'DONE').length;
      const overdue = mTasks.filter((t) => t.status !== 'DONE' && t.dueDate && t.dueDate < now).length;
      const mCommits = commitments.filter((c) => c.responsibleUserId === m.userId);
      const fulfilled = mCommits.filter((c) => c.status === 'FULFILLED').length;
      return {
        name: m.user.fullName,
        totalTasks: mTasks.length,
        completedTasks: done,
        overdueTasks: overdue,
        completionRate: mTasks.length > 0 ? Math.round((done / mTasks.length) * 100) : 100,
        promisesFulfilled: fulfilled,
        totalPromises: mCommits.length,
      };
    });

    const departmentProductivity = departments.map((d) => {
      const dTasks = tasks.filter((t) => t.departmentId === d.id);
      const dDone = dTasks.filter((t) => t.status === 'DONE').length;
      const dOpps = opportunities.filter((o) => o.departmentId === d.id);
      return {
        name: d.name,
        code: d.code,
        tasksTotal: dTasks.length,
        tasksCompleted: dDone,
        completionRate: dTasks.length > 0 ? Math.round((dDone / dTasks.length) * 100) : 100,
        dealsCount: dOpps.length,
        pipelineValue: dOpps.reduce((s, o) => s + Number(o.value), 0),
      };
    });

    const healthyCount = customers.filter((c) => c.healthStatus === 'HEALTHY').length;
    const wfSucceeded = workflows.filter((w) => w.status === 'SUCCEEDED').length;
    const wfNonTest = workflows.filter((w) => w.status !== 'TEST_MODE').length;

    return {
      currencyCode: tenant.currencyCode,
      salesPerformance: {
        totalDeals: opportunities.length,
        wonDeals: wonDeals.length,
        lostDeals: lostDeals.length,
        openDeals: openDeals.length,
        openValue: openDeals.reduce((s, o) => s + Number(o.value), 0),
        wonValue: wonDeals.reduce((s, o) => s + Number(o.value), 0),
        winRatePercent: closedTotal > 0 ? Number(((wonDeals.length / closedTotal) * 100).toFixed(1)) : 0,
        byStage: Array.from(stageMap.values()),
        byOwner: Array.from(ownerMap.values()),
      },
      leadConversion: {
        totalLeads: leads.length,
        converted: leadStatusMap.get('CONVERTED')?.count || 0,
        conversionRate:
          leads.length > 0
            ? Number((((leadStatusMap.get('CONVERTED')?.count || 0) / leads.length) * 100).toFixed(1))
            : 0,
        byStatus: Array.from(leadStatusMap.values()),
        bySource: Array.from(leadSourceMap.values()),
      },
      customerAcquisitionAndRetention: {
        totalCustomers: customers.length,
        healthy: healthyCount,
        needsAttention: customers.filter((c) => c.healthStatus === 'NEEDS_ATTENTION').length,
        atRisk: customers.filter((c) => c.healthStatus === 'AT_RISK').length,
        retentionRate: customers.length > 0 ? Number(((healthyCount / customers.length) * 100).toFixed(1)) : 100,
        topCustomers: customers.slice(0, 10).map((c) => ({
          id: c.id,
          name: c.name,
          industry: c.industry || 'General',
          ltv: Number(c.lifetimeValue),
          healthStatus: c.healthStatus,
          healthScore: c.healthScore,
          effortScore: c.effortScore,
        })),
      },
      revenueAndInvoices: {
        totalBilled,
        totalCollected,
        outstanding,
        taxTotal,
        overdueCount: overdueList.length,
        overdueAmount: overdueList.reduce((s, i) => s + Number(i.balanceDue), 0),
        monthlyTrend: Array.from(monthMap.values()),
        overdueInvoices: overdueList.slice(0, 15).map((i) => ({
          invoiceNumber: i.invoiceNumber,
          customerName: i.customer.name,
          balanceDue: Number(i.balanceDue),
          currencyCode: i.currencyCode,
          dueDate: i.dueDate,
          status: i.status,
        })),
      },
      marketingRoi: {
        campaignCount: campaigns.length,
        spend: marketingSpend,
        attributedRevenue: marketingRev,
        formSubmissions,
        roiPercent: marketingSpend > 0 ? Number((((marketingRev - marketingSpend) / marketingSpend) * 100).toFixed(1)) : 0,
        campaigns: campaigns.map((c) => {
          const sp = Number(c.actualSpend || c.budget || 0);
          const rev = Number(c.attributedRev || 0);
          return {
            name: c.name,
            channel: c.channel,
            status: c.status,
            budget: Number(c.budget),
            spend: sp,
            attributedRevenue: rev,
            roiPercent: sp > 0 ? Number((((rev - sp) / sp) * 100).toFixed(1)) : 0,
          };
        }),
      },
      supportPerformance: {
        totalTickets: tickets.length,
        open: tickets.filter((t) => !['RESOLVED', 'CLOSED'].includes(t.status)).length,
        resolved: resolvedTickets,
        escalated: tickets.filter((t) => t.status === 'ESCALATED').length,
        resolutionRate: tickets.length > 0 ? Number(((resolvedTickets / tickets.length) * 100).toFixed(1)) : 100,
        byPriority: Array.from(priorityMap.values()),
      },
      workflowEfficiency: {
        totalExecutions: workflows.length,
        succeeded: wfSucceeded,
        failed: workflows.filter((w) => w.status === 'FAILED').length,
        testRuns: workflows.filter((w) => w.status === 'TEST_MODE').length,
        successRate: wfNonTest > 0 ? Number(((wfSucceeded / wfNonTest) * 100).toFixed(1)) : 100,
        recentExecutions: workflows.slice(0, 10).map((w) => ({
          workflowName: w.workflow.name,
          status: w.status,
          isTestMode: w.isTestMode,
          startedAt: w.startedAt,
        })),
      },
      employeeProductivity,
      departmentProductivity,
    };
  }

  async runCustomReport(
    tenant: TenantContext,
    dto: {
      entity: CustomReportEntity;
      statusFilter?: string;
      startDate?: string;
      endDate?: string;
      sortDir?: 'asc' | 'desc';
      limit?: number;
    },
  ) {
    const orgId = tenant.organizationId;
    const take = Math.min(200, Math.max(1, dto.limit || 50));
    const dir = dto.sortDir === 'asc' ? 'asc' : 'desc';
    const dateRange = this.buildDateRange(dto.startDate, dto.endDate);

    switch (dto.entity) {
      case 'LEADS': {
        const rows = await this.prisma.lead.findMany({
          where: {
            ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
            deletedAt: null,
            ...(dto.statusFilter ? { statusCode: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: {
            assignedToUser: { select: { fullName: true } },
            source: { select: { name: true } },
          },
          take,
          orderBy: { createdAt: dir },
        });
        return rows.map((r) => ({
          Name: `${r.firstName} ${r.lastName}`.trim(),
          Company: r.companyName || '—',
          Email: r.email || '—',
          Phone: r.phone || '—',
          Source: r.source?.name || 'Direct',
          Status: r.statusCode,
          EstimatedValue: Number(r.estimatedValue || 0),
          AssignedTo: r.assignedToUser?.fullName || 'Unassigned',
          Created: r.createdAt.toISOString().slice(0, 10),
        }));
      }
      case 'CUSTOMERS': {
        const rows = await this.prisma.customer.findMany({
          where: {
            ...buildRecordScopeFilter(tenant, 'ownerUserId'),
            deletedAt: null,
            ...(dto.statusFilter ? { healthStatus: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: { ownerUser: { select: { fullName: true } } },
          take,
          orderBy: { lifetimeValue: dir },
        });
        return rows.map((r) => ({
          Customer: r.name,
          Type: r.type,
          Industry: r.industry || 'General',
          Email: r.email || '—',
          Health: r.healthStatus,
          HealthScore: r.healthScore,
          EffortScore: r.effortScore,
          LifetimeValue: Number(r.lifetimeValue),
          Owner: r.ownerUser?.fullName || 'Unassigned',
        }));
      }
      case 'OPPORTUNITIES': {
        const rows = await this.prisma.opportunity.findMany({
          where: {
            ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
            deletedAt: null,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: {
            customer: { select: { name: true } },
            stage: { select: { name: true } },
            assignedToUser: { select: { fullName: true } },
          },
          take,
          orderBy: { value: dir },
        });
        return rows.map((r) => ({
          DealTitle: r.title,
          Customer: r.customer.name,
          Stage: r.stage.name,
          Status: r.status,
          ProbabilityPct: r.probability,
          Value: Number(r.value),
          Currency: r.currencyCode,
          Owner: r.assignedToUser?.fullName || 'Unassigned',
          CloseDate: r.expectedCloseDate ? r.expectedCloseDate.toISOString().slice(0, 10) : '—',
        }));
      }
      case 'INVOICES': {
        const rows = await this.prisma.invoice.findMany({
          where: {
            organizationId: orgId,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { issueDate: dateRange } : {}),
          },
          include: { customer: { select: { name: true } } },
          take,
          orderBy: { issueDate: dir },
        });
        return rows.map((r) => ({
          InvoiceNumber: r.invoiceNumber,
          Customer: r.customer.name,
          TaxMode: r.taxType,
          Subtotal: Number(r.subtotal),
          TaxAmount: Number(r.taxAmount),
          Total: Number(r.totalAmount),
          Paid: Number(r.paidAmount),
          BalanceDue: Number(r.balanceDue),
          Currency: r.currencyCode,
          Status: r.status,
          DueDate: r.dueDate.toISOString().slice(0, 10),
        }));
      }
      case 'TICKETS': {
        const rows = await this.prisma.supportTicket.findMany({
          where: {
            organizationId: orgId,
            deletedAt: null,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: {
            customer: { select: { name: true } },
            assignedToUser: { select: { fullName: true } },
          },
          take,
          orderBy: { createdAt: dir },
        });
        return rows.map((r) => ({
          TicketNumber: r.ticketNumber,
          Subject: r.subject,
          Customer: r.customer?.name || 'General',
          Priority: r.priorityLevel,
          Status: r.status,
          ReopenedCount: r.reopenedCount,
          AssignedTo: r.assignedToUser?.fullName || 'Unassigned',
          Created: r.createdAt.toISOString().slice(0, 10),
        }));
      }
      case 'TASKS': {
        const rows = await this.prisma.task.findMany({
          where: {
            ...buildRecordScopeFilter(tenant, 'assignedToUserId'),
            deletedAt: null,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: {
            assignedToUser: { select: { fullName: true } },
            customer: { select: { name: true } },
          },
          take,
          orderBy: { createdAt: dir },
        });
        return rows.map((r) => ({
          Title: r.title,
          Priority: r.priority,
          Status: r.status,
          AssignedTo: r.assignedToUser?.fullName || 'Unassigned',
          Customer: r.customer?.name || 'Internal',
          DueDate: r.dueDate ? r.dueDate.toISOString().slice(0, 10) : '—',
        }));
      }
      case 'CAMPAIGNS': {
        const rows = await this.prisma.campaign.findMany({
          where: {
            organizationId: orgId,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          take,
          orderBy: { createdAt: dir },
        });
        return rows.map((r) => ({
          Campaign: r.name,
          Channel: r.channel,
          Status: r.status,
          Budget: Number(r.budget),
          ActualSpend: Number(r.actualSpend),
          AttributedRevenue: Number(r.attributedRev),
          Created: r.createdAt.toISOString().slice(0, 10),
        }));
      }
      case 'PAYMENTS': {
        const rows = await this.prisma.payment.findMany({
          where: { organizationId: orgId, ...(dateRange ? { paidAt: dateRange } : {}) },
          include: { customer: { select: { name: true } } },
          take,
          orderBy: { paidAt: dir },
        });
        return rows.map((r) => ({
          PaymentNumber: r.paymentNumber,
          Customer: r.customer.name,
          Amount: Number(r.amount),
          Currency: r.currencyCode,
          Method: r.method,
          Reference: r.reference || '—',
          PaidAt: r.paidAt.toISOString().slice(0, 10),
        }));
      }
      case 'COMMITMENTS': {
        const rows = await this.prisma.customerCommitment.findMany({
          where: {
            organizationId: orgId,
            ...(dto.statusFilter ? { status: dto.statusFilter } : {}),
            ...(dateRange ? { createdAt: dateRange } : {}),
          },
          include: {
            customer: { select: { name: true } },
            responsibleUser: { select: { fullName: true } },
          },
          take,
          orderBy: { dueDate: dir },
        });
        return rows.map((r) => ({
          Promise: r.title,
          Customer: r.customer.name,
          Owner: r.responsibleUser?.fullName || 'Unassigned',
          Priority: r.priority,
          Status: r.status,
          DueDate: r.dueDate.toISOString().slice(0, 10),
        }));
      }
      default:
        throw new BadRequestException('Unsupported report entity');
    }
  }

  async emailReport(
    tenant: TenantContext,
    dto: { toEmail: string; title: string; rows?: Array<Record<string, unknown>> },
  ) {
    if (!dto.toEmail?.trim()) throw new BadRequestException('Recipient email is required');
    const overview = await this.getStandardReports(tenant);
    const rows = dto.rows && dto.rows.length > 0 ? dto.rows.slice(0, 50) : [];
    const cols = rows.length > 0 ? Object.keys(rows[0]) : [];
    const tableHtml =
      rows.length > 0
        ? `<table style="border-collapse:collapse;width:100%;font-size:12px;margin-top:12px;">
            <thead><tr>${cols.map((c) => `<th style="border:1px solid #cbd5e1;padding:6px;background:#f8fafc;text-align:left;">${escapeHtml(c)}</th>`).join('')}</tr></thead>
            <tbody>${rows.map((r) => `<tr>${cols.map((c) => `<td style="border:1px solid #e2e8f0;padding:6px;">${escapeHtml(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>`
        : '';

    const html = `
      <h2>${escapeHtml(dto.title || 'Zyra CRM Executive Report')}</h2>
      <p>Generated on ${new Date().toISOString().slice(0, 10)}</p>
      <ul>
        <li><strong>Lead Conversion:</strong> ${overview.leadConversion.conversionRate}% (${overview.leadConversion.converted}/${overview.leadConversion.totalLeads})</li>
        <li><strong>Revenue Collected:</strong> ${tenant.currencyCode} ${overview.revenueAndInvoices.totalCollected.toLocaleString()} (Outstanding: ${tenant.currencyCode} ${overview.revenueAndInvoices.outstanding.toLocaleString()})</li>
        <li><strong>Win Rate:</strong> ${overview.salesPerformance.winRatePercent}% (${overview.salesPerformance.wonDeals} won / ${overview.salesPerformance.totalDeals} deals)</li>
        <li><strong>Support Resolution:</strong> ${overview.supportPerformance.resolutionRate}% (${overview.supportPerformance.resolved}/${overview.supportPerformance.totalTickets})</li>
      </ul>
      ${tableHtml}
    `;

    const res = await this.queueService.deliverEmail(
      dto.toEmail.trim(),
      dto.title || 'Zyra CRM Business Report',
      html,
      { organizationId: tenant.organizationId, throwOnError: false, recordLog: true, source: 'report_email' },
    );
    return { to: dto.toEmail.trim(), ...res };
  }
}
