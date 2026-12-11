import { Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../common/services/audit.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
  ) {}

  async list(tenant: TenantContext, query: { search?: string; healthStatus?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 25)));
    const scopeWhere = buildRecordScopeFilter(tenant, 'ownerUserId');

    const where = {
      ...scopeWhere,
      deletedAt: null,
      ...(query.healthStatus ? { healthStatus: query.healthStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' as const } },
              { email: { contains: query.search, mode: 'insensitive' as const } },
              { industry: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          ownerUser: { select: { id: true, fullName: true } },
          contacts: { where: { isPrimary: true }, take: 1 },
          tagAssignments: { include: { tag: true } },
          _count: { select: { opportunities: true, invoices: true, supportTickets: true } },
        },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  async create(
    tenant: TenantContext,
    dto: {
      type?: string;
      name: string;
      email?: string;
      phone?: string;
      industry?: string;
      category?: string;
      website?: string;
      taxNumber?: string;
      segment?: string;
      ownerUserId?: string | null;
      departmentId?: string | null;
      branchId?: string | null;
      address?: { line1?: string; city?: string; state?: string; postalCode?: string; country?: string };
      tags?: string[];
    },
  ) {
    const orgId = tenant.organizationId;
    const customer = await this.prisma.withTenantContext(orgId, async (tx) => {
      const created = await tx.customer.create({
        data: {
          organizationId: orgId,
          type: dto.type || 'BUSINESS',
          name: dto.name,
          email: dto.email || null,
          phone: dto.phone || null,
          industry: dto.industry || null,
          category: dto.category || 'Standard',
          website: dto.website || null,
          taxNumber: dto.taxNumber || null,
          segment: dto.segment || 'Growth',
          ownerUserId: dto.ownerUserId || tenant.userId,
          departmentId: dto.departmentId || tenant.departmentId,
          branchId: dto.branchId || tenant.branchId,
          preferences: { create: { organizationId: orgId } },
        },
      });

      if (dto.address && (dto.address.line1 || dto.address.city || dto.address.country)) {
        await tx.customerAddress.create({
          data: {
            organizationId: orgId,
            customerId: created.id,
            line1: dto.address.line1 || '',
            city: dto.address.city || '',
            state: dto.address.state || '',
            postalCode: dto.address.postalCode || '',
            country: dto.address.country || '',
          },
        });
      }

      if (dto.tags && dto.tags.length > 0) {
        for (const tagName of dto.tags) {
          const tag = await tx.customerTag.upsert({
            where: { organizationId_name: { organizationId: orgId, name: tagName } },
            update: {},
            create: { organizationId: orgId, name: tagName },
          });
          await tx.customerTagAssignment.create({
            data: { customerId: created.id, tagId: tag.id },
          });
        }
      }

      return created;
    });

    await this.audit.log({
      organizationId: orgId,
      actorUserId: tenant.userId,
      action: 'CUSTOMER_CREATED',
      entityType: 'Customer',
      entityId: customer.id,
    });
    return customer;
  }

  async getById(tenant: TenantContext, id: string) {
    const scopeWhere = buildRecordScopeFilter(tenant, 'ownerUserId');
    const customer = await this.prisma.customer.findFirst({
      where: { ...scopeWhere, id, deletedAt: null },
      include: {
        ownerUser: { select: { id: true, fullName: true, email: true } },
        contacts: true,
        addresses: true,
        tagAssignments: { include: { tag: true } },
        notes: { orderBy: { createdAt: 'desc' } },
        preferences: true,
        interactions: { orderBy: { createdAt: 'desc' }, take: 25 },
        opportunities: { include: { stage: true }, orderBy: { createdAt: 'desc' } },
        quotations: { orderBy: { createdAt: 'desc' }, take: 10 },
        invoices: { orderBy: { issueDate: 'desc' }, take: 15 },
        payments: { orderBy: { paidAt: 'desc' }, take: 15 },
        supportTickets: { orderBy: { createdAt: 'desc' }, take: 15 },
        tasks: { orderBy: { createdAt: 'desc' }, take: 15 },
        commitments: { orderBy: { dueDate: 'asc' } },
        documents: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
        consents: { orderBy: { recordedAt: 'desc' } },
        healthScores: { orderBy: { calculatedAt: 'desc' }, take: 1 },
      },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async update(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.getById(tenant, id);
    const updated = await this.prisma.customer.update({
      where: { id: existing.id },
      data: {
        ...(dto.name !== undefined ? { name: String(dto.name) } : {}),
        ...(dto.email !== undefined ? { email: dto.email ? String(dto.email) : null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone ? String(dto.phone) : null } : {}),
        ...(dto.industry !== undefined ? { industry: String(dto.industry) } : {}),
        ...(dto.category !== undefined ? { category: String(dto.category) } : {}),
        ...(dto.segment !== undefined ? { segment: String(dto.segment) } : {}),
        ...(dto.website !== undefined ? { website: String(dto.website) } : {}),
        ...(dto.taxNumber !== undefined ? { taxNumber: String(dto.taxNumber) } : {}),
      },
    });
    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.CUSTOMER_UPDATED, updated);
    return updated;
  }

  async addContact(
    tenant: TenantContext,
    dto: { customerId: string; firstName: string; lastName?: string; email?: string; phone?: string; designation?: string; isPrimary?: boolean },
  ) {
    const cust = await this.getById(tenant, dto.customerId);
    return this.prisma.contact.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        firstName: dto.firstName,
        lastName: dto.lastName || '',
        email: dto.email || null,
        phone: dto.phone || null,
        designation: dto.designation || null,
        isPrimary: Boolean(dto.isPrimary),
      },
    });
  }

  async addNote(tenant: TenantContext, customerId: string, content: string, isPinned = false) {
    const cust = await this.getById(tenant, customerId);
    return this.prisma.customerNote.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        authorUserId: tenant.userId,
        content,
        isPinned,
      },
    });
  }

  async addInteraction(
    tenant: TenantContext,
    customerId: string,
    dto: { channel: string; direction?: string; subject: string; summary: string; sentiment?: string; departmentHops?: number; repeatedInfoAsk?: boolean },
  ) {
    const cust = await this.getById(tenant, customerId);
    const interaction = await this.prisma.customerInteraction.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        actorUserId: tenant.userId,
        channel: dto.channel,
        direction: dto.direction || 'OUTBOUND',
        subject: dto.subject,
        summary: dto.summary,
        sentiment: dto.sentiment || 'NEUTRAL',
        departmentHops: dto.departmentHops || 0,
        repeatedInfoAsk: Boolean(dto.repeatedInfoAsk),
      },
    });
    await this.recalculateHealthAndEffort(tenant, cust.id);
    return interaction;
  }

  async getTimeline(tenant: TenantContext, customerId: string) {
    const cust = await this.getById(tenant, customerId);
    const events = [
      ...cust.interactions.map((i) => ({ id: i.id, kind: 'INTERACTION', title: i.subject, detail: i.summary, date: i.createdAt })),
      ...cust.notes.map((n) => ({ id: n.id, kind: 'NOTE', title: 'Internal Note', detail: n.content, date: n.createdAt })),
      ...cust.opportunities.map((o) => ({ id: o.id, kind: 'DEAL', title: o.title, detail: `${o.status} · ${Number(o.value)}`, date: o.createdAt })),
      ...cust.invoices.map((inv) => ({ id: inv.id, kind: 'INVOICE', title: inv.invoiceNumber, detail: `${inv.status} · ${Number(inv.totalAmount)}`, date: inv.issueDate })),
      ...cust.supportTickets.map((t) => ({ id: t.id, kind: 'TICKET', title: `${t.ticketNumber}: ${t.subject}`, detail: t.status, date: t.createdAt })),
      ...cust.commitments.map((c) => ({ id: c.id, kind: 'COMMITMENT', title: c.title, detail: c.status, date: c.createdAt })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return events;
  }

  async getRelationships(tenant: TenantContext, customerId: string) {
    await this.getById(tenant, customerId);
    return this.prisma.customerRelationship.findMany({
      where: { organizationId: tenant.organizationId, OR: [{ customerId }, { relatedCustomerId: customerId }] },
    });
  }

  async addRelationship(
    tenant: TenantContext,
    customerId: string,
    dto: { relatedCustomerId: string; relationshipType: string; notes?: string },
  ) {
    await this.getById(tenant, customerId);
    return this.prisma.customerRelationship.create({
      data: {
        organizationId: tenant.organizationId,
        customerId,
        relatedCustomerId: dto.relatedCustomerId,
        relationshipType: dto.relationshipType,
        notes: dto.notes,
      },
    });
  }

  async recalculateHealthAndEffort(tenant: TenantContext, customerId: string) {
    const cust = await this.getById(tenant, customerId);
    const overdueInvoices = cust.invoices.filter((i) => i.status === 'OVERDUE').length;
    const escalatedOrReopened = cust.supportTickets.filter((t) => t.status === 'ESCALATED' || t.reopenedCount > 0).length;
    const overdueCommitments = cust.commitments.filter((c) => c.status === 'OVERDUE').length;
    const completedCommitments = cust.commitments.filter((c) => c.status === 'COMPLETED').length;
    const negativeInteractions = cust.interactions.filter((i) => i.sentiment === 'NEGATIVE').length;

    let health = 85;
    health -= overdueInvoices * 18;
    health -= escalatedOrReopened * 15;
    health -= overdueCommitments * 15;
    health -= negativeInteractions * 8;
    health += Math.min(15, completedCommitments * 5 + cust.payments.length * 4);
    health = Math.max(5, Math.min(100, health));

    const band = health >= 75 ? 'HEALTHY' : health >= 50 ? 'NEEDS_ATTENTION' : 'AT_RISK';

    // Transparent Customer Effort Score (lower is better; 0-100)
    const hops = cust.supportTickets.reduce((a, t) => a + t.departmentHops, 0) + cust.interactions.reduce((a, i) => a + i.departmentHops, 0);
    const repeats = cust.interactions.filter((i) => i.repeatedInfoAsk).length;
    const reopens = cust.supportTickets.reduce((a, t) => a + t.reopenedCount, 0);
    const effort = Math.min(100, 10 + hops * 8 + repeats * 12 + reopens * 14);

    const breakdown = {
      paymentHealth: Math.max(0, 100 - overdueInvoices * 35),
      supportFriction: Math.max(0, 100 - escalatedOrReopened * 30),
      commitmentFulfilment: Math.max(0, 100 - overdueCommitments * 30),
      engagementCount: cust.interactions.length,
      effortFactors: { departmentHops: hops, repeatedInfoRequests: repeats, reopenedTickets: reopens },
    };

    await this.prisma.customer.update({
      where: { id: cust.id },
      data: { healthScore: health, healthStatus: band, effortScore: effort },
    });

    return this.prisma.relationshipHealthScore.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        overallScore: health,
        band,
        breakdownJson: breakdown,
      },
    });
  }

  async listSegments(tenant: TenantContext) {
    return this.prisma.customerSegment.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSegment(tenant: TenantContext, dto: { name: string; description?: string; rulesJson?: object }) {
    return this.prisma.customerSegment.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        description: dto.description,
        rulesJson: dto.rulesJson ?? {},
      },
    });
  }

  async remove(tenant: TenantContext, id: string) {
    const cust = await this.getById(tenant, id);
    await this.prisma.customer.update({ where: { id: cust.id }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }
}

