import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../common/services/audit.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
  ) {}

  private computeLeadScore(lead: {
    email?: string | null;
    phone?: string | null;
    companyName?: string | null;
    estimatedValue?: unknown;
    statusCode?: string;
  }) {
    let score = 20;
    const factors: Record<string, number> = { base: 20 };
    if (lead.email) {
      score += 15;
      factors.email = 15;
    }
    if (lead.phone) {
      score += 10;
      factors.phone = 10;
    }
    if (lead.companyName) {
      score += 15;
      factors.company = 15;
    }
    const val = Number(lead.estimatedValue || 0);
    if (val >= 25000) {
      score += 25;
      factors.dealSize = 25;
    } else if (val >= 5000) {
      score += 15;
      factors.dealSize = 15;
    }
    if (lead.statusCode === 'QUALIFIED' || lead.statusCode === 'PROPOSAL' || lead.statusCode === 'NEGOTIATION') {
      score += 15;
      factors.stageMomentum = 15;
    }
    const clamped = Math.min(100, score);
    const grade = clamped >= 75 ? 'A' : clamped >= 50 ? 'B' : 'C';
    return { score: clamped, grade, factors };
  }

  async list(
    tenant: TenantContext,
    query: { search?: string; statusCode?: string; page?: number; limit?: number },
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 25)));
    const scopeWhere = buildRecordScopeFilter(tenant, 'assignedToUserId');

    const where = {
      ...scopeWhere,
      deletedAt: null,
      ...(query.statusCode ? { statusCode: query.statusCode } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' as const } },
              { lastName: { contains: query.search, mode: 'insensitive' as const } },
              { email: { contains: query.search, mode: 'insensitive' as const } },
              { companyName: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          source: true,
          assignedToUser: { select: { id: true, fullName: true, email: true } },
          scores: { orderBy: { calculatedAt: 'desc' }, take: 1 },
        },
      }),
      this.prisma.lead.count({ where }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  }

  async findDuplicates(organizationId: string, email?: string | null, phone?: string | null) {
    if (!email && !phone) return [];
    const conditions: Array<Record<string, unknown>> = [];
    if (email) conditions.push({ email: { equals: email.trim(), mode: 'insensitive' } });
    if (phone) conditions.push({ phone: phone.trim() });
    return this.prisma.lead.findMany({
      where: { organizationId, deletedAt: null, OR: conditions },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, companyName: true },
    });
  }

  async create(
    tenant: TenantContext,
    dto: {
      firstName: string;
      lastName?: string;
      email?: string;
      phone?: string;
      companyName?: string;
      jobTitle?: string;
      sourceName?: string;
      statusCode?: string;
      estimatedValue?: number;
      notes?: string;
      assignedToUserId?: string | null;
      departmentId?: string | null;
      branchId?: string | null;
      followUpAt?: string | null;
    },
  ) {
    const orgId = tenant.organizationId;
    const duplicates = await this.findDuplicates(orgId, dto.email, dto.phone);

    let sourceId: string | null = null;
    if (dto.sourceName) {
      const source = await this.prisma.leadSource.upsert({
        where: { organizationId_name: { organizationId: orgId, name: dto.sourceName } },
        update: {},
        create: { organizationId: orgId, name: dto.sourceName, channel: 'MANUAL' },
      });
      sourceId = source.id;
    }

    const lead = await this.prisma.withTenantContext(orgId, async (tx) => {
      const created = await tx.lead.create({
        data: {
          organizationId: orgId,
          sourceId,
          statusCode: dto.statusCode || 'NEW',
          firstName: dto.firstName,
          lastName: dto.lastName || '',
          email: dto.email || null,
          phone: dto.phone || null,
          companyName: dto.companyName || null,
          jobTitle: dto.jobTitle || null,
          estimatedValue: dto.estimatedValue || 0,
          notes: dto.notes || null,
          assignedToUserId: dto.assignedToUserId || tenant.userId,
          departmentId: dto.departmentId || tenant.departmentId,
          branchId: dto.branchId || tenant.branchId,
          followUpAt: dto.followUpAt ? new Date(dto.followUpAt) : null,
          createdByUserId: tenant.userId,
        },
      });

      const scoreData = this.computeLeadScore(created);
      await tx.leadScore.create({
        data: {
          organizationId: orgId,
          leadId: created.id,
          score: scoreData.score,
          grade: scoreData.grade,
          factorsJson: scoreData.factors,
        },
      });

      await tx.leadActivity.create({
        data: {
          organizationId: orgId,
          leadId: created.id,
          actorUserId: tenant.userId,
          activityType: 'CREATED',
          summary: `Lead created (${created.statusCode})`,
        },
      });

      return created;
    });

    this.realtime.emitToOrganization(orgId, SOCKET_EVENTS.LEAD_CREATED, lead);
    if (lead.assignedToUserId) {
      this.realtime.emitToOrganization(orgId, SOCKET_EVENTS.LEAD_ASSIGNED, {
        leadId: lead.id,
        assignedToUserId: lead.assignedToUserId,
      });
    }

    await this.audit.log({
      organizationId: orgId,
      actorUserId: tenant.userId,
      action: 'LEAD_CREATED',
      entityType: 'Lead',
      entityId: lead.id,
    });

    return { lead, duplicateWarnings: duplicates };
  }

  async getById(tenant: TenantContext, id: string) {
    const scopeWhere = buildRecordScopeFilter(tenant, 'assignedToUserId');
    const lead = await this.prisma.lead.findFirst({
      where: { ...scopeWhere, id, deletedAt: null },
      include: {
        source: true,
        assignedToUser: { select: { id: true, fullName: true, email: true } },
        activities: { orderBy: { createdAt: 'desc' } },
        scores: { orderBy: { calculatedAt: 'desc' }, take: 3 },
      },
    });
    if (!lead) throw new NotFoundException('Lead not found');
    return lead;
  }

  async update(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.getById(tenant, id);
    const updated = await this.prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...(dto.firstName !== undefined ? { firstName: String(dto.firstName) } : {}),
        ...(dto.lastName !== undefined ? { lastName: String(dto.lastName) } : {}),
        ...(dto.email !== undefined ? { email: dto.email ? String(dto.email) : null } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone ? String(dto.phone) : null } : {}),
        ...(dto.companyName !== undefined ? { companyName: dto.companyName ? String(dto.companyName) : null } : {}),
        ...(dto.statusCode !== undefined ? { statusCode: String(dto.statusCode) } : {}),
        ...(dto.estimatedValue !== undefined ? { estimatedValue: Number(dto.estimatedValue) } : {}),
        ...(dto.notes !== undefined ? { notes: String(dto.notes) } : {}),
        ...(dto.assignedToUserId !== undefined ? { assignedToUserId: dto.assignedToUserId ? String(dto.assignedToUserId) : null } : {}),
        ...(dto.followUpAt !== undefined ? { followUpAt: dto.followUpAt ? new Date(String(dto.followUpAt)) : null } : {}),
        ...(dto.markContacted ? { lastContactedAt: new Date() } : {}),
      },
    });

    const scoreData = this.computeLeadScore(updated);
    await this.prisma.leadScore.create({
      data: {
        organizationId: tenant.organizationId,
        leadId: updated.id,
        score: scoreData.score,
        grade: scoreData.grade,
        factorsJson: scoreData.factors,
      },
    });

    if (dto.statusCode && dto.statusCode !== existing.statusCode) {
      await this.prisma.leadActivity.create({
        data: {
          organizationId: tenant.organizationId,
          leadId: updated.id,
          actorUserId: tenant.userId,
          activityType: 'STATUS_CHANGE',
          summary: `Status changed from ${existing.statusCode} to ${dto.statusCode}`,
        },
      });
    }

    if (dto.assignedToUserId && dto.assignedToUserId !== existing.assignedToUserId) {
      this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.LEAD_ASSIGNED, {
        leadId: updated.id,
        assignedToUserId: updated.assignedToUserId,
      });
    }

    return updated;
  }

  async addActivity(tenant: TenantContext, id: string, dto: { activityType: string; summary: string }) {
    const lead = await this.getById(tenant, id);
    const activity = await this.prisma.leadActivity.create({
      data: {
        organizationId: tenant.organizationId,
        leadId: lead.id,
        actorUserId: tenant.userId,
        activityType: dto.activityType || 'NOTE',
        summary: dto.summary,
      },
    });
    await this.prisma.lead.update({
      where: { id: lead.id },
      data: { lastContactedAt: new Date() },
    });
    return activity;
  }

  async convertToCustomer(
    tenant: TenantContext,
    id: string,
    options: { createOpportunity?: boolean; opportunityTitle?: string; opportunityValue?: number },
  ) {
    const lead = await this.getById(tenant, id);
    if (lead.statusCode === 'CONVERTED' && lead.convertedCustomerId) {
      throw new BadRequestException('Lead has already been converted');
    }

    return this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      const customerName = lead.companyName || `${lead.firstName} ${lead.lastName}`.trim();
      const customer = await tx.customer.create({
        data: {
          organizationId: tenant.organizationId,
          type: lead.companyName ? 'BUSINESS' : 'INDIVIDUAL',
          name: customerName,
          email: lead.email,
          phone: lead.phone,
          ownerUserId: lead.assignedToUserId || tenant.userId,
          departmentId: lead.departmentId || tenant.departmentId,
          branchId: lead.branchId || tenant.branchId,
        },
      });

      await tx.contact.create({
        data: {
          organizationId: tenant.organizationId,
          customerId: customer.id,
          firstName: lead.firstName,
          lastName: lead.lastName,
          email: lead.email,
          phone: lead.phone,
          designation: lead.jobTitle,
          isPrimary: true,
        },
      });

      let opportunity = null;
      if (options.createOpportunity) {
        const defaultPipeline = await tx.pipeline.findFirst({
          where: { organizationId: tenant.organizationId },
          include: { stages: { orderBy: { sortOrder: 'asc' } } },
        });
        if (defaultPipeline && defaultPipeline.stages.length > 0) {
          const firstStage = defaultPipeline.stages[0];
          opportunity = await tx.opportunity.create({
            data: {
              organizationId: tenant.organizationId,
              customerId: customer.id,
              pipelineId: defaultPipeline.id,
              stageId: firstStage.id,
              title: options.opportunityTitle || `${customerName} Opportunity`,
              value: options.opportunityValue ?? lead.estimatedValue,
              probability: firstStage.probability,
              assignedToUserId: lead.assignedToUserId || tenant.userId,
              departmentId: lead.departmentId,
              branchId: lead.branchId,
            },
          });
        }
      }

      await tx.lead.update({
        where: { id: lead.id },
        data: {
          statusCode: 'CONVERTED',
          convertedCustomerId: customer.id,
          convertedAt: new Date(),
        },
      });

      await tx.leadActivity.create({
        data: {
          organizationId: tenant.organizationId,
          leadId: lead.id,
          actorUserId: tenant.userId,
          activityType: 'CONVERTED',
          summary: `Converted to customer ${customer.name}`,
        },
      });

      return { customer, opportunity };
    });
  }

  async bulkAction(
    tenant: TenantContext,
    dto: { ids: string[]; action: 'ASSIGN' | 'STATUS' | 'DELETE'; assignedToUserId?: string; statusCode?: string },
  ) {
    if (!dto.ids || dto.ids.length === 0) throw new BadRequestException('No lead IDs provided');
    const where = { organizationId: tenant.organizationId, id: { in: dto.ids }, deletedAt: null };
    if (dto.action === 'ASSIGN' && dto.assignedToUserId) {
      await this.prisma.lead.updateMany({ where, data: { assignedToUserId: dto.assignedToUserId } });
    } else if (dto.action === 'STATUS' && dto.statusCode) {
      await this.prisma.lead.updateMany({ where, data: { statusCode: dto.statusCode } });
    } else if (dto.action === 'DELETE') {
      await this.prisma.lead.updateMany({ where, data: { deletedAt: new Date() } });
    }
    return { updated: dto.ids.length };
  }

  async importLeads(
    tenant: TenantContext,
    rows: Array<{ firstName: string; lastName?: string; email?: string; phone?: string; companyName?: string; estimatedValue?: number }>,
  ) {
    let createdCount = 0;
    let duplicateCount = 0;
    for (const row of rows.slice(0, 500)) {
      if (!row.firstName) continue;
      const dups = await this.findDuplicates(tenant.organizationId, row.email, row.phone);
      if (dups.length > 0) {
        duplicateCount++;
        continue;
      }
      await this.create(tenant, { ...row, sourceName: 'CSV Import' });
      createdCount++;
    }
    return { createdCount, duplicateCount };
  }

  async remove(tenant: TenantContext, id: string) {
    const lead = await this.getById(tenant, id);
    await this.prisma.lead.update({ where: { id: lead.id }, data: { deletedAt: new Date() } });
    return { deleted: true };
  }
}

