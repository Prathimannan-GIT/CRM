import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zyra/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../common/services/audit.service';
import { QueueService } from '../queue/queue.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
    private readonly queueService: QueueService,
  ) {}

  async listPipelines(tenant: TenantContext) {
    return this.prisma.pipeline.findMany({
      where: { organizationId: tenant.organizationId },
      include: { stages: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async createPipeline(
    tenant: TenantContext,
    dto: { name: string; stages: Array<{ name: string; probability: number; color?: string }> },
  ) {
    return this.prisma.pipeline.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        stages: {
          create: dto.stages.map((s, idx) => ({
            organizationId: tenant.organizationId,
            name: s.name,
            probability: s.probability,
            sortOrder: idx,
            color: s.color || '#4F46E5',
            isWon: s.probability === 100,
          })),
        },
      },
      include: { stages: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async listOpportunities(tenant: TenantContext, query: { status?: string; pipelineId?: string; search?: string }) {
    const scopeWhere = buildRecordScopeFilter(tenant, 'assignedToUserId');
    return this.prisma.opportunity.findMany({
      where: {
        ...scopeWhere,
        deletedAt: null,
        ...(query.status ? { status: query.status } : {}),
        ...(query.pipelineId ? { pipelineId: query.pipelineId } : {}),
        ...(query.search ? { title: { contains: query.search, mode: 'insensitive' as const } } : {}),
      },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        stage: true,
        pipeline: { select: { id: true, name: true } },
        assignedToUser: { select: { id: true, fullName: true } },
        quotations: { select: { id: true, quotationNumber: true, status: true, totalAmount: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createOpportunity(
    tenant: TenantContext,
    dto: {
      title: string;
      customerId: string;
      pipelineId?: string;
      stageId?: string;
      value: number;
      currencyCode?: string;
      probability?: number;
      expectedCloseDate?: string | null;
      competitors?: string;
      assignedToUserId?: string | null;
      departmentId?: string | null;
      branchId?: string | null;
      description?: string;
    },
  ) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!customer) throw new NotFoundException('Customer not found in organization');

    let pipelineId = dto.pipelineId;
    let stageId = dto.stageId;
    let defaultProbability = dto.probability ?? 20;

    if (!pipelineId || !stageId) {
      const pipeline = await this.prisma.pipeline.findFirst({
        where: { organizationId: tenant.organizationId },
        include: { stages: { orderBy: { sortOrder: 'asc' } } },
      });
      if (!pipeline || pipeline.stages.length === 0) {
        throw new BadRequestException('No pipeline stages configured for organization');
      }
      pipelineId = pipeline.id;
      stageId = stageId || pipeline.stages[0].id;
      const foundStage = pipeline.stages.find((s) => s.id === stageId);
      if (foundStage && dto.probability === undefined) defaultProbability = foundStage.probability;
    }

    const opp = await this.prisma.opportunity.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: customer.id,
        pipelineId,
        stageId,
        title: dto.title,
        description: dto.description,
        value: dto.value,
        currencyCode: dto.currencyCode || tenant.currencyCode,
        probability: defaultProbability,
        competitors: dto.competitors,
        expectedCloseDate: dto.expectedCloseDate ? new Date(dto.expectedCloseDate) : null,
        assignedToUserId: dto.assignedToUserId || tenant.userId,
        departmentId: dto.departmentId || tenant.departmentId,
        branchId: dto.branchId || tenant.branchId,
      },
      include: { customer: true, stage: true },
    });

    await this.prisma.opportunityActivity.create({
      data: {
        organizationId: tenant.organizationId,
        opportunityId: opp.id,
        actorUserId: tenant.userId,
        activityType: 'CREATED',
        summary: `Opportunity created at stage ${opp.stage.name}`,
      },
    });
    return opp;
  }

  async updateOpportunity(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.prisma.opportunity.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Opportunity not found');
    return this.prisma.opportunity.update({
      where: { id: existing.id },
      data: {
        ...(dto.title !== undefined ? { title: String(dto.title) } : {}),
        ...(dto.value !== undefined ? { value: Number(dto.value) } : {}),
        ...(dto.probability !== undefined ? { probability: Number(dto.probability) } : {}),
        ...(dto.status !== undefined ? { status: String(dto.status), closedAt: dto.status !== 'OPEN' ? new Date() : null } : {}),
        ...(dto.lostReason !== undefined ? { lostReason: String(dto.lostReason) } : {}),
        ...(dto.competitors !== undefined ? { competitors: String(dto.competitors) } : {}),
      },
      include: { customer: true, stage: true },
    });
  }

  async moveStage(tenant: TenantContext, id: string, stageId: string) {
    const opp = await this.prisma.opportunity.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
      include: { stage: true },
    });
    if (!opp) throw new NotFoundException('Opportunity not found');

    const targetStage = await this.prisma.pipelineStage.findFirst({
      where: { id: stageId, organizationId: tenant.organizationId },
    });
    if (!targetStage) throw new NotFoundException('Target stage not found');

    const nextStatus = targetStage.isWon ? 'WON' : targetStage.isLost ? 'LOST' : 'OPEN';
    const updated = await this.prisma.opportunity.update({
      where: { id: opp.id },
      data: {
        stageId: targetStage.id,
        probability: targetStage.probability,
        status: nextStatus,
        stageEnteredAt: new Date(),
        closedAt: nextStatus !== 'OPEN' ? new Date() : null,
      },
      include: { customer: true, stage: true },
    });

    await this.prisma.opportunityActivity.create({
      data: {
        organizationId: tenant.organizationId,
        opportunityId: opp.id,
        actorUserId: tenant.userId,
        activityType: 'STAGE_CHANGE',
        summary: `Moved from ${opp.stage.name} to ${targetStage.name}`,
      },
    });

    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.DEAL_STAGE_CHANGED, {
      opportunityId: updated.id,
      title: updated.title,
      stageName: targetStage.name,
      status: updated.status,
    });

    return updated;
  }

  async listProducts(tenant: TenantContext) {
    return this.prisma.product.findMany({ where: { organizationId: tenant.organizationId }, orderBy: { name: 'asc' } });
  }

  async createProduct(tenant: TenantContext, dto: { sku: string; name: string; category?: string; unitPrice: number; description?: string }) {
    return this.prisma.product.create({
      data: {
        organizationId: tenant.organizationId,
        sku: dto.sku,
        name: dto.name,
        category: dto.category || 'General',
        unitPrice: dto.unitPrice,
        currencyCode: tenant.currencyCode,
        description: dto.description,
      },
    });
  }

  async listServices(tenant: TenantContext) {
    return this.prisma.service.findMany({ where: { organizationId: tenant.organizationId }, orderBy: { name: 'asc' } });
  }

  async listQuotations(tenant: TenantContext) {
    return this.prisma.quotation.findMany({
      where: { organizationId: tenant.organizationId },
      include: { customer: { select: { id: true, name: true } }, items: true, discountApprovals: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createQuotation(
    tenant: TenantContext,
    dto: {
      customerId: string;
      opportunityId?: string | null;
      validUntil?: string | null;
      discountPercent?: number;
      taxRatePercent?: number;
      notes?: string;
      items: Array<{ name: string; description?: string; quantity: number; unitPrice: number; productId?: string | null }>;
    },
  ) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    const subtotal = dto.items.reduce((s, item) => s + Number(item.quantity) * Number(item.unitPrice), 0);
    const discountPct = Number(dto.discountPercent || 0);
    const discountAmount = Number(((subtotal * discountPct) / 100).toFixed(2));
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number(((taxable * Number(dto.taxRatePercent || 0)) / 100).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));
    const needsApproval = discountPct > 10;

    const quoteNumber = `QT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const quote = await this.prisma.quotation.create({
      data: {
        organizationId: tenant.organizationId,
        quotationNumber: quoteNumber,
        customerId: customer.id,
        opportunityId: dto.opportunityId || null,
        status: needsApproval ? 'PENDING_APPROVAL' : 'SENT',
        subtotal,
        discountPercent: discountPct,
        discountAmount,
        taxAmount,
        totalAmount,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : new Date(Date.now() + 30 * 86400_000),
        notes: dto.notes,
        createdByUserId: tenant.userId,
        items: {
          create: dto.items.map((it) => ({
            productId: it.productId || null,
            name: it.name,
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            lineTotal: Number((it.quantity * it.unitPrice).toFixed(2)),
          })),
        },
      },
      include: { items: true, customer: true },
    });

    if (needsApproval) {
      await this.prisma.discountApproval.create({
        data: {
          organizationId: tenant.organizationId,
          quotationId: quote.id,
          requestedByUserId: tenant.userId,
          discountPercent: discountPct,
          reason: 'Discount exceeds standard 10% threshold',
        },
      });
    }

    return quote;
  }

  async approveQuotation(tenant: TenantContext, id: string, approve = true) {
    const quote = await this.prisma.quotation.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!quote) throw new NotFoundException('Quotation not found');

    const updated = await this.prisma.quotation.update({
      where: { id: quote.id },
      data: {
        status: approve ? 'APPROVED' : 'REJECTED',
        approvedByUserId: tenant.userId,
        approvedAt: new Date(),
      },
      include: { items: true, customer: true },
    });

    await this.prisma.discountApproval.updateMany({
      where: { quotationId: quote.id, status: 'PENDING' },
      data: {
        status: approve ? 'APPROVED' : 'REJECTED',
        approvedByUserId: tenant.userId,
        decidedAt: new Date(),
      },
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: approve ? 'QUOTATION_APPROVED' : 'QUOTATION_REJECTED',
      entityType: 'Quotation',
      entityId: quote.id,
    });

    return updated;
  }

  async getSalesTargetsAndForecast(tenant: TenantContext) {
    const [targets, opps, commissions] = await Promise.all([
      this.prisma.salesTarget.findMany({ where: { organizationId: tenant.organizationId } }),
      this.prisma.opportunity.findMany({
        where: { organizationId: tenant.organizationId, deletedAt: null },
        include: { stage: true },
      }),
      this.prisma.salesCommission.findMany({ where: { organizationId: tenant.organizationId } }),
    ]);

    const wonDeals = opps.filter((o) => o.status === 'WON');
    const lostDeals = opps.filter((o) => o.status === 'LOST');
    const openDeals = opps.filter((o) => o.status === 'OPEN');
    const weightedForecast = openDeals.reduce((sum, o) => sum + (Number(o.value) * o.probability) / 100, 0);
    const totalClosed = wonDeals.length + lostDeals.length;
    const winRate = totalClosed > 0 ? Number(((wonDeals.length / totalClosed) * 100).toFixed(1)) : 0;

    return {
      targets,
      commissions,
      analytics: {
        wonCount: wonDeals.length,
        wonValue: wonDeals.reduce((s, d) => s + Number(d.value), 0),
        lostCount: lostDeals.length,
        openCount: openDeals.length,
        weightedForecast: Number(weightedForecast.toFixed(2)),
        winRatePercent: winRate,
      },
    };
  }

  async createSalesTarget(tenant: TenantContext, dto: { periodLabel: string; targetAmount: number }) {
    return this.prisma.salesTarget.create({
      data: {
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        periodLabel: dto.periodLabel,
        targetAmount: dto.targetAmount,
      },
    });
  }

  async sendQuotationEmail(tenant: TenantContext, id: string, toEmail?: string) {
    const quote = await this.prisma.quotation.findFirst({
      where: { id, organizationId: tenant.organizationId },
      include: { customer: true, items: true, organization: { select: { name: true, currencyCode: true } } },
    });
    if (!quote) throw new NotFoundException('Quotation not found');

    const recipient = toEmail?.trim() || quote.customer?.email;
    if (!recipient) {
      throw new BadRequestException('Customer has no email address. Provide a recipient email.');
    }

    const cur = quote.organization.currencyCode || tenant.currencyCode;
    const html = `
      <h2>Quotation ${quote.quotationNumber} from ${quote.organization.name}</h2>
      <p>Dear ${quote.customer.name},</p>
      <ul>${quote.items.map((it) => `<li>${it.name} × ${Number(it.quantity)} = ${cur} ${Number(it.lineTotal).toFixed(2)}</li>`).join('')}</ul>
      <p><strong>Discount:</strong> ${Number(quote.discountPercent)}% | <strong>Total Quote:</strong> ${cur} ${Number(quote.totalAmount).toFixed(2)}</p>
      <p>You can approve or review this quotation inside your Customer Portal.</p>
    `;

    const delivery = await this.queueService.deliverEmail(
      recipient,
      `Quotation ${quote.quotationNumber} from ${quote.organization.name}`,
      html,
      { organizationId: tenant.organizationId, throwOnError: false, recordLog: true, source: `quote:${quote.quotationNumber}` },
    );

    if (quote.status === 'DRAFT') {
      await this.prisma.quotation.update({ where: { id: quote.id }, data: { status: 'SENT' } });
    }

    return { quotationNumber: quote.quotationNumber, to: recipient, ...delivery };
  }

  async convertQuotationToInvoice(tenant: TenantContext, id: string) {
    const quote = await this.prisma.quotation.findFirst({
      where: { id, organizationId: tenant.organizationId },
      include: { customer: true, items: true },
    });
    if (!quote) throw new NotFoundException('Quotation not found');

    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const invoice = await this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      return tx.invoice.create({
        data: {
          organizationId: tenant.organizationId,
          invoiceNumber,
          customerId: quote.customerId,
          quotationId: quote.id,
          currencyCode: tenant.currencyCode,
          status: 'SENT',
          dueDate: new Date(Date.now() + 14 * 86400_000),
          subtotal: quote.subtotal,
          discountAmount: quote.discountAmount,
          taxType: 'STANDARD',
          taxRatePercent: 0,
          taxAmount: quote.taxAmount,
          taxBreakdown: { tax: Number(quote.taxAmount) },
          totalAmount: quote.totalAmount,
          paidAmount: 0,
          balanceDue: quote.totalAmount,
          notes: `Converted from Quotation ${quote.quotationNumber}`,
          createdByUserId: tenant.userId,
          items: {
            create: quote.items.map((it) => ({
              name: it.name,
              description: it.description,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              lineTotal: it.lineTotal,
            })),
          },
        },
        include: { customer: true, items: true },
      });
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'QUOTATION_CONVERTED_TO_INVOICE',
      entityType: 'Invoice',
      entityId: invoice.id,
      details: { quotationId: quote.id, invoiceNumber },
    });

    return invoice;
  }
}

