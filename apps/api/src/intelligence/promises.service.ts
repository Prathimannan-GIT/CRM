import { Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { QueueService } from '../queue/queue.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class PromisesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly queueService: QueueService,
  ) {}

  async list(tenant: TenantContext, status?: string) {
    // Auto-flag overdue active promises cleanly on read
    await this.prisma.customerCommitment.updateMany({
      where: {
        organizationId: tenant.organizationId,
        status: 'ACTIVE',
        dueDate: { lt: new Date() },
      },
      data: { status: 'OVERDUE' },
    });

    const items = await this.prisma.customerCommitment.findMany({
      where: { organizationId: tenant.organizationId, ...(status ? { status } : {}) },
      include: {
        customer: { select: { id: true, name: true } },
        responsibleUser: { select: { id: true, fullName: true } },
        events: { orderBy: { createdAt: 'desc' } },
      },
      orderBy: { dueDate: 'asc' },
    });

    const total = items.length;
    const completed = items.filter((c) => c.status === 'COMPLETED').length;
    const overdue = items.filter((c) => c.status === 'OVERDUE' || c.status === 'ESCALATED').length;
    const fulfilmentRate = total > 0 ? Number(((completed / Math.max(1, completed + overdue)) * 100).toFixed(1)) : 100;

    return { items, metrics: { total, completed, overdue, active: items.filter((c) => c.status === 'ACTIVE').length, fulfilmentRate } };
  }

  async create(
    tenant: TenantContext,
    dto: {
      title: string;
      description?: string;
      type: string;
      customerId: string;
      responsibleUserId?: string | null;
      dueDate: string;
      priority?: string;
      source?: string;
      isAiSuggested?: boolean;
    },
  ) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!cust) throw new NotFoundException('Customer not found');

    const due = new Date(dto.dueDate);
    const initialStatus = dto.isAiSuggested ? 'SUGGESTED' : due < new Date() ? 'OVERDUE' : 'ACTIVE';

    return this.prisma.customerCommitment.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        responsibleUserId: dto.responsibleUserId || tenant.userId,
        title: dto.title,
        description: dto.description,
        type: dto.type,
        priority: dto.priority || 'MEDIUM',
        status: initialStatus,
        source: dto.source || 'Manual Entry',
        dueDate: due,
        isAiSuggested: Boolean(dto.isAiSuggested),
        events: {
          create: [{ eventType: 'CREATED', actorUserId: tenant.userId, notes: `Commitment logged (${initialStatus})` }],
        },
      },
      include: { customer: true, responsibleUser: { select: { id: true, fullName: true } } },
    });
  }

  async update(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.prisma.customerCommitment.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!existing) throw new NotFoundException('Commitment not found');
    return this.prisma.customerCommitment.update({
      where: { id },
      data: {
        ...(dto.status ? { status: String(dto.status) } : {}),
        ...(dto.priority ? { priority: String(dto.priority) } : {}),
        ...(dto.title ? { title: String(dto.title) } : {}),
      },
    });
  }

  async complete(tenant: TenantContext, id: string, completionEvidence: string) {
    const existing = await this.prisma.customerCommitment.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!existing) throw new NotFoundException('Commitment not found');
    return this.prisma.customerCommitment.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        completionEvidence: completionEvidence || 'Fulfilled and verified',
        events: {
          create: [{ eventType: 'COMPLETED', actorUserId: tenant.userId, notes: completionEvidence }],
        },
      },
    });
  }

  async escalate(tenant: TenantContext, id: string, notes: string) {
    const existing = await this.prisma.customerCommitment.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!existing) throw new NotFoundException('Commitment not found');
    const updated = await this.prisma.customerCommitment.update({
      where: { id },
      data: {
        status: 'ESCALATED',
        escalationLevel: { increment: 1 },
        events: { create: [{ eventType: 'ESCALATED', actorUserId: tenant.userId, notes }] },
      },
    });
    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.COMMITMENT_OVERDUE, updated);
    if (existing.responsibleUserId) {
      await this.queueService.dispatchInAppNotification({
        organizationId: tenant.organizationId,
        userId: existing.responsibleUserId,
        type: 'COMMITMENT_ESCALATED',
        title: 'Commitment Escalated',
        body: `"${existing.title}" has been escalated to management.`,
        linkUrl: '/intelligence/promises',
      });
    }
    return updated;
  }
}

