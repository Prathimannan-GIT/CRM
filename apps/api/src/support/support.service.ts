import { Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { QueueService } from '../queue/queue.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly queueService: QueueService,
  ) {}

  async listTickets(tenant: TenantContext, query: { status?: string; priorityLevel?: string }) {
    return this.prisma.supportTicket.findMany({
      where: {
        organizationId: tenant.organizationId,
        deletedAt: null,
        ...(query.status ? { status: query.status } : {}),
        ...(query.priorityLevel ? { priorityLevel: query.priorityLevel } : {}),
      },
      include: {
        customer: { select: { id: true, name: true } },
        assignedToUser: { select: { id: true, fullName: true } },
        comments: { orderBy: { createdAt: 'asc' } },
        escalations: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTicket(
    tenant: TenantContext,
    dto: { subject: string; description: string; customerId?: string | null; categoryName?: string; priorityLevel?: string; assignedToUserId?: string | null },
  ) {
    const slaHours = dto.priorityLevel === 'CRITICAL' ? 4 : dto.priorityLevel === 'HIGH' ? 12 : 24;
    const ticketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;

    const ticket = await this.prisma.supportTicket.create({
      data: {
        organizationId: tenant.organizationId,
        ticketNumber,
        customerId: dto.customerId || null,
        categoryName: dto.categoryName || 'General Support',
        priorityLevel: dto.priorityLevel || 'MEDIUM',
        status: dto.assignedToUserId ? 'ASSIGNED' : 'OPEN',
        subject: dto.subject,
        description: dto.description,
        assignedToUserId: dto.assignedToUserId || null,
        slaDueAt: new Date(Date.now() + slaHours * 3600_000),
        createdByUserId: tenant.userId,
      },
      include: { customer: { select: { id: true, name: true } } },
    });

    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.TICKET_CREATED, ticket);
    return ticket;
  }

  async updateTicket(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Support ticket not found');

    const nextStatus = dto.status ? String(dto.status) : existing.status;
    const reopened = (existing.status === 'RESOLVED' || existing.status === 'CLOSED') && nextStatus === 'OPEN';

    return this.prisma.supportTicket.update({
      where: { id: existing.id },
      data: {
        ...(dto.status !== undefined ? { status: nextStatus } : {}),
        ...(dto.priorityLevel !== undefined ? { priorityLevel: String(dto.priorityLevel) } : {}),
        ...(reopened ? { reopenedCount: { increment: 1 } } : {}),
      },
    });
  }

  async assignTicket(tenant: TenantContext, id: string, assigneeUserId: string) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Support ticket not found');

    const updated = await this.prisma.supportTicket.update({
      where: { id: existing.id },
      data: {
        assignedToUserId: assigneeUserId,
        status: existing.status === 'OPEN' ? 'ASSIGNED' : existing.status,
        departmentHops: existing.assignedToUserId && existing.assignedToUserId !== assigneeUserId ? { increment: 1 } : undefined,
      },
    });
    await this.prisma.ticketAssignment.create({
      data: { organizationId: tenant.organizationId, ticketId: existing.id, assigneeUserId },
    });
    await this.queueService.dispatchInAppNotification({
      organizationId: tenant.organizationId,
      userId: assigneeUserId,
      type: 'TICKET_ASSIGNED',
      title: `Ticket ${existing.ticketNumber} Assigned`,
      body: existing.subject,
      linkUrl: '/support',
    });
    return updated;
  }

  async escalateTicket(tenant: TenantContext, id: string, reason: string) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Support ticket not found');

    const updated = await this.prisma.supportTicket.update({
      where: { id: existing.id },
      data: { status: 'ESCALATED' },
    });
    await this.prisma.ticketEscalation.create({
      data: {
        organizationId: tenant.organizationId,
        ticketId: existing.id,
        escalatedByUserId: tenant.userId,
        reason: reason || 'Manual escalation requested',
      },
    });
    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.TICKET_ESCALATED, updated);
    return updated;
  }

  async resolveTicket(tenant: TenantContext, id: string, resolutionNote?: string) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Support ticket not found');

    if (resolutionNote) {
      await this.prisma.ticketComment.create({
        data: {
          organizationId: tenant.organizationId,
          ticketId: existing.id,
          authorUserId: tenant.userId,
          body: resolutionNote,
          isInternal: false,
        },
      });
    }
    return this.prisma.supportTicket.update({
      where: { id: existing.id },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
  }

  async addComment(tenant: TenantContext, id: string, body: string, isInternal = false) {
    const existing = await this.prisma.supportTicket.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Support ticket not found');
    return this.prisma.ticketComment.create({
      data: {
        organizationId: tenant.organizationId,
        ticketId: existing.id,
        authorUserId: tenant.userId,
        body,
        isInternal,
      },
    });
  }

  async listKnowledgeBase(tenant: TenantContext) {
    return this.prisma.knowledgeArticle.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createKnowledgeArticle(tenant: TenantContext, dto: { title: string; category?: string; content: string; isPublic?: boolean }) {
    const slug = `${dto.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(100 + Math.random() * 900)}`;
    return this.prisma.knowledgeArticle.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title,
        slug,
        category: dto.category || 'General',
        content: dto.content,
        isPublic: dto.isPublic !== false,
        authorUserId: tenant.userId,
      },
    });
  }

  async listSlaPolicies(tenant: TenantContext) {
    return this.prisma.slaPolicy.findMany({ where: { organizationId: tenant.organizationId } });
  }
}

