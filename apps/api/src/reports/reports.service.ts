import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStandardReports(tenant: TenantContext) {
    const orgId = tenant.organizationId;
    const [
      leads,
      customers,
      opportunities,
      invoices,
      campaigns,
      tickets,
      tasks,
      workflows,
      members,
    ] = await Promise.all([
      this.prisma.lead.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { statusCode: true, estimatedValue: true, createdAt: true } }),
      this.prisma.customer.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { healthStatus: true, lifetimeValue: true, createdAt: true } }),
      this.prisma.opportunity.findMany({ where: { organizationId: orgId, deletedAt: null }, include: { stage: true } }),
      this.prisma.invoice.findMany({ where: { organizationId: orgId }, select: { status: true, totalAmount: true, paidAmount: true, balanceDue: true } }),
      this.prisma.campaign.findMany({ where: { organizationId: orgId }, select: { name: true, budget: true, actualSpend: true, attributedRev: true, status: true } }),
      this.prisma.supportTicket.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { status: true, priorityLevel: true, reopenedCount: true } }),
      this.prisma.task.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { status: true, assignedToUserId: true, departmentId: true } }),
      this.prisma.workflowExecution.findMany({ where: { organizationId: orgId }, select: { status: true } }),
      this.prisma.organizationMembership.findMany({ where: { organizationId: orgId }, include: { user: { select: { id: true, fullName: true } } } }),
    ]);

    const leadByStatus = leads.reduce<Record<string, number>>((acc, l) => {
      acc[l.statusCode] = (acc[l.statusCode] || 0) + 1;
      return acc;
    }, {});

    const totalBilled = invoices.reduce((s, i) => s + Number(i.totalAmount), 0);
    const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
    const outstanding = invoices.reduce((s, i) => s + Number(i.balanceDue), 0);

    const marketingSpend = campaigns.reduce((s, c) => s + Number(c.actualSpend || c.budget), 0);
    const marketingRev = campaigns.reduce((s, c) => s + Number(c.attributedRev), 0);

    const employeeProductivity = members.map((m) => {
      const mTasks = tasks.filter((t) => t.assignedToUserId === m.userId);
      const done = mTasks.filter((t) => t.status === 'DONE').length;
      return {
        name: m.user.fullName,
        totalTasks: mTasks.length,
        completedTasks: done,
        completionRate: mTasks.length > 0 ? Math.round((done / mTasks.length) * 100) : 100,
      };
    });

    return {
      salesPerformance: {
        totalDeals: opportunities.length,
        wonDeals: opportunities.filter((o) => o.status === 'WON').length,
        openValue: opportunities.filter((o) => o.status === 'OPEN').reduce((s, o) => s + Number(o.value), 0),
      },
      leadConversion: {
        totalLeads: leads.length,
        converted: leadByStatus['CONVERTED'] || 0,
        conversionRate: leads.length > 0 ? Number((((leadByStatus['CONVERTED'] || 0) / leads.length) * 100).toFixed(1)) : 0,
        byStatus: leadByStatus,
      },
      customerAcquisitionAndRetention: {
        totalCustomers: customers.length,
        healthy: customers.filter((c) => c.healthStatus === 'HEALTHY').length,
        needsAttention: customers.filter((c) => c.healthStatus === 'NEEDS_ATTENTION').length,
        atRisk: customers.filter((c) => c.healthStatus === 'AT_RISK').length,
      },
      revenueAndInvoices: {
        totalBilled,
        totalCollected,
        outstanding,
        overdueCount: invoices.filter((i) => i.status === 'OVERDUE').length,
      },
      marketingRoi: {
        campaignCount: campaigns.length,
        spend: marketingSpend,
        attributedRevenue: marketingRev,
        roiPercent: marketingSpend > 0 ? Number((((marketingRev - marketingSpend) / marketingSpend) * 100).toFixed(1)) : 0,
      },
      supportPerformance: {
        totalTickets: tickets.length,
        resolved: tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length,
        escalated: tickets.filter((t) => t.status === 'ESCALATED').length,
      },
      workflowEfficiency: {
        totalExecutions: workflows.length,
        succeeded: workflows.filter((w) => w.status === 'SUCCEEDED').length,
        failed: workflows.filter((w) => w.status === 'FAILED').length,
      },
      employeeProductivity,
    };
  }

  async runCustomReport(
    tenant: TenantContext,
    dto: { entity: 'LEADS' | 'CUSTOMERS' | 'OPPORTUNITIES' | 'INVOICES' | 'TICKETS' | 'TASKS'; statusFilter?: string; limit?: number },
  ) {
    const orgId = tenant.organizationId;
    const take = Math.min(200, Math.max(1, dto.limit || 50));

    switch (dto.entity) {
      case 'LEADS':
        return this.prisma.lead.findMany({
          where: { organizationId: orgId, deletedAt: null, ...(dto.statusFilter ? { statusCode: dto.statusFilter } : {}) },
          take,
          orderBy: { createdAt: 'desc' },
        });
      case 'CUSTOMERS':
        return this.prisma.customer.findMany({
          where: { organizationId: orgId, deletedAt: null, ...(dto.statusFilter ? { healthStatus: dto.statusFilter } : {}) },
          take,
          orderBy: { lifetimeValue: 'desc' },
        });
      case 'OPPORTUNITIES':
        return this.prisma.opportunity.findMany({
          where: { organizationId: orgId, deletedAt: null, ...(dto.statusFilter ? { status: dto.statusFilter } : {}) },
          include: { customer: { select: { name: true } }, stage: { select: { name: true } } },
          take,
          orderBy: { value: 'desc' },
        });
      case 'INVOICES':
        return this.prisma.invoice.findMany({
          where: { organizationId: orgId, ...(dto.statusFilter ? { status: dto.statusFilter } : {}) },
          include: { customer: { select: { name: true } } },
          take,
          orderBy: { issueDate: 'desc' },
        });
      case 'TICKETS':
        return this.prisma.supportTicket.findMany({
          where: { organizationId: orgId, deletedAt: null, ...(dto.statusFilter ? { status: dto.statusFilter } : {}) },
          take,
          orderBy: { createdAt: 'desc' },
        });
      case 'TASKS':
        return this.prisma.task.findMany({
          where: { organizationId: orgId, deletedAt: null, ...(dto.statusFilter ? { status: dto.statusFilter } : {}) },
          take,
          orderBy: { createdAt: 'desc' },
        });
      default:
        throw new BadRequestException('Unsupported report entity');
    }
  }
}

