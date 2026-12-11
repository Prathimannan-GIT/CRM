import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class BusinessTwinService {
  constructor(private readonly prisma: PrismaService) {}

  async getBusinessTwinOverview(tenant: TenantContext) {
    const orgId = tenant.organizationId;
    const [
      customers,
      leads,
      opportunities,
      employees,
      projects,
      tasks,
      departments,
      invoices,
      tickets,
      recentSnapshots,
    ] = await Promise.all([
      this.prisma.customer.count({ where: { organizationId: orgId, deletedAt: null } }),
      this.prisma.lead.count({ where: { organizationId: orgId, deletedAt: null } }),
      this.prisma.opportunity.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { value: true, status: true } }),
      this.prisma.organizationMembership.count({ where: { organizationId: orgId, status: 'ACTIVE' } }),
      this.prisma.project.count({ where: { organizationId: orgId } }),
      this.prisma.task.findMany({ where: { organizationId: orgId, deletedAt: null }, select: { status: true } }),
      this.prisma.department.findMany({ where: { organizationId: orgId }, select: { id: true, name: true } }),
      this.prisma.invoice.findMany({ where: { organizationId: orgId }, select: { totalAmount: true, paidAmount: true, balanceDue: true } }),
      this.prisma.supportTicket.count({ where: { organizationId: orgId, deletedAt: null, status: { notIn: ['RESOLVED', 'CLOSED'] } } }),
      this.prisma.businessTwinSnapshot.findMany({ where: { organizationId: orgId }, orderBy: { capturedAt: 'desc' }, take: 5 }),
    ]);

    const totalRevenue = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
    const openPipeline = opportunities.filter((o) => o.status === 'OPEN').reduce((s, o) => s + Number(o.value), 0);
    const openTasks = tasks.filter((t) => t.status !== 'DONE').length;

    const nodes = [
      { id: 'leads', label: 'Leads', count: leads, group: 'acquisition' },
      { id: 'customers', label: 'Customers', count: customers, group: 'crm' },
      { id: 'opportunities', label: 'Pipeline Deals', count: opportunities.length, value: openPipeline, group: 'sales' },
      { id: 'revenue', label: 'Collected Revenue', value: totalRevenue, group: 'finance' },
      { id: 'employees', label: 'Employees', count: employees, group: 'org' },
      { id: 'departments', label: 'Departments', count: departments.length, group: 'org' },
      { id: 'projects', label: 'Projects', count: projects, group: 'ops' },
      { id: 'tasks', label: 'Open Tasks', count: openTasks, group: 'ops' },
      { id: 'tickets', label: 'Active Tickets', count: tickets, group: 'support' },
    ];

    const edges = [
      { source: 'leads', target: 'customers', relation: 'Conversion Flow' },
      { source: 'customers', target: 'opportunities', relation: 'Pipeline Generation' },
      { source: 'opportunities', target: 'revenue', relation: 'Closed-Won Billing' },
      { source: 'employees', target: 'tasks', relation: 'Execution Capacity' },
      { source: 'departments', target: 'employees', relation: 'Org Structure' },
      { source: 'projects', target: 'tasks', relation: 'Deliverables' },
      { source: 'customers', target: 'tickets', relation: 'Support Load' },
    ];

    const metrics = {
      customers,
      leads,
      openPipeline,
      totalRevenue,
      employees,
      departments: departments.length,
      projects,
      openTasks,
      activeTickets: tickets,
    };

    await this.prisma.businessTwinSnapshot.create({
      data: {
        organizationId: orgId,
        metricsJson: metrics,
        topologyJson: { nodes, edges },
      },
    });

    return { metrics, topology: { nodes, edges }, recentSnapshots };
  }

  async listSimulations(tenant: TenantContext) {
    return this.prisma.simulationScenario.findMany({
      where: { organizationId: tenant.organizationId },
      include: { assumptions: true, results: { orderBy: { computedAt: 'desc' }, take: 1 } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSimulation(
    tenant: TenantContext,
    dto: {
      name: string;
      description?: string;
      scenarioType?: 'BUSINESS_TWIN' | 'WHAT_IF';
      pricingChangePct?: number;
      marketingSpendChangePct?: number;
      salesTargetChangePct?: number;
      newHiresCount?: number;
      retentionChangePct?: number;
      newBranchesCount?: number;
      opexChangePct?: number;
    },
  ) {
    const assumptions = [
      { key: 'pricingChangePct', label: 'Pricing Change', value: dto.pricingChangePct ?? 0, unit: '%' },
      { key: 'marketingSpendChangePct', label: 'Marketing Spend Change', value: dto.marketingSpendChangePct ?? 0, unit: '%' },
      { key: 'salesTargetChangePct', label: 'Sales Target Delta', value: dto.salesTargetChangePct ?? 0, unit: '%' },
      { key: 'newHiresCount', label: 'New Employees Hired', value: dto.newHiresCount ?? 0, unit: 'headcount' },
      { key: 'retentionChangePct', label: 'Customer Retention Delta', value: dto.retentionChangePct ?? 0, unit: '%' },
      { key: 'newBranchesCount', label: 'New Branches Opened', value: dto.newBranchesCount ?? 0, unit: 'branches' },
      { key: 'opexChangePct', label: 'Operational Expenses Change', value: dto.opexChangePct ?? 0, unit: '%' },
    ];

    const scenario = await this.prisma.simulationScenario.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        description: dto.description,
        scenarioType: dto.scenarioType || 'WHAT_IF',
        createdById: tenant.userId,
        assumptions: { create: assumptions },
      },
      include: { assumptions: true },
    });

    const result = await this.runSimulation(tenant, scenario.id);
    return { scenario, result };
  }

  async runSimulation(tenant: TenantContext, scenarioId: string) {
    const scenario = await this.prisma.simulationScenario.findFirst({
      where: { id: scenarioId, organizationId: tenant.organizationId },
      include: { assumptions: true },
    });
    if (!scenario) throw new NotFoundException('Simulation scenario not found');

    const map = new Map(scenario.assumptions.map((a) => [a.key, Number(a.value)]));
    const pricingPct = map.get('pricingChangePct') || 0;
    const marketingPct = map.get('marketingSpendChangePct') || 0;
    const salesTargetPct = map.get('salesTargetChangePct') || 0;
    const newHires = map.get('newHiresCount') || 0;
    const retentionPct = map.get('retentionChangePct') || 0;
    const newBranches = map.get('newBranchesCount') || 0;
    const opexPct = map.get('opexChangePct') || 0;

    // Anchor strictly to actual DB baseline (isolated from real financial mutation)
    const [paidAgg, oppAgg, custCount, empCount, leadCount] = await Promise.all([
      this.prisma.invoice.aggregate({ where: { organizationId: tenant.organizationId }, _sum: { totalAmount: true } }),
      this.prisma.opportunity.aggregate({ where: { organizationId: tenant.organizationId, status: 'OPEN' }, _sum: { value: true } }),
      this.prisma.customer.count({ where: { organizationId: tenant.organizationId, deletedAt: null } }),
      this.prisma.organizationMembership.count({ where: { organizationId: tenant.organizationId, status: 'ACTIVE' } }),
      this.prisma.lead.count({ where: { organizationId: tenant.organizationId, deletedAt: null } }),
    ]);

    const baseRevenue = Math.max(10000, Number(paidAgg._sum.totalAmount || 0) + Number(oppAgg._sum.value || 0) * 0.4);
    const baseOpex = baseRevenue * 0.55;
    const baseConversion = leadCount > 0 ? 18 : 15;

    const revenueFactor =
      1 +
      pricingPct / 100 +
      (marketingPct * 0.35) / 100 +
      (salesTargetPct * 0.25) / 100 +
      (retentionPct * 0.8) / 100 +
      newBranches * 0.12 +
      newHires * 0.03;

    const costFactor =
      1 + opexPct / 100 + (marketingPct * 0.15) / 100 + newHires * 0.06 + newBranches * 0.18;

    const projectedRevenue = Number((baseRevenue * Math.max(0.2, revenueFactor)).toFixed(2));
    const projectedCosts = Number((baseOpex * Math.max(0.2, costFactor)).toFixed(2));
    const projectedProfit = Number((projectedRevenue - projectedCosts).toFixed(2));
    const baseProfit = Number((baseRevenue - baseOpex).toFixed(2));
    const projectedCustomers = Math.max(
      1,
      Math.round(custCount * (1 + (marketingPct * 0.3 + retentionPct * 0.9) / 100 + newBranches * 0.1)),
    );
    const projectedConversion = Number(Math.max(1, Math.min(85, baseConversion * (1 + (salesTargetPct * 0.2 - pricingPct * 0.1) / 100))).toFixed(1));
    const workloadIndex = Math.round(100 * (projectedCustomers / Math.max(1, custCount || 1)) * ((empCount || 1) / Math.max(1, (empCount || 1) + newHires)));

    const risks: string[] = [];
    if (pricingPct > 15) risks.push('Aggressive price increase (>15%) may increase short-term customer churn.');
    if (retentionPct < 0) risks.push('Negative retention assumption compounds recurring revenue loss over 12 months.');
    if (workloadIndex > 125) risks.push('Projected customer growth outpaces team capacity — support SLA risk.');
    if (newBranches > 0 && newHires < newBranches * 2) risks.push('New branch expansion without proportional hiring increases operational strain.');

    const dataQualityScore = Math.min(95, 45 + Math.min(25, custCount * 5) + Math.min(25, leadCount * 3));

    return this.prisma.simulationResult.create({
      data: {
        scenarioId: scenario.id,
        baselineJson: {
          revenue: baseRevenue,
          costs: baseOpex,
          profitability: baseProfit,
          customers: custCount,
          conversionRate: baseConversion,
          employees: empCount,
        },
        projectedJson: {
          revenue: projectedRevenue,
          costs: projectedCosts,
          profitability: projectedProfit,
          customers: projectedCustomers,
          conversionRate: projectedConversion,
          workloadIndex,
          employees: empCount + newHires,
        },
        risksJson: risks,
        dataQualityScore,
        disclaimer:
          'Simulated scenario output is an analytical estimate based on historical CRM records and user-supplied assumptions. It is not a guaranteed forecast and does not modify actual accounting records.',
      },
    });
  }
}

