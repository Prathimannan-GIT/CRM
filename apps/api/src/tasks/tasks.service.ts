import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zyra/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { QueueService } from '../queue/queue.service';
import { TenantContext, buildRecordScopeFilter } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly queueService: QueueService,
  ) {}

  async listProjects(tenant: TenantContext) {
    return this.prisma.project.findMany({
      where: { organizationId: tenant.organizationId },
      include: { _count: { select: { tasks: true, members: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProject(
    tenant: TenantContext,
    dto: { name: string; description?: string; customerId?: string; startDate?: string; dueDate?: string },
  ) {
    return this.prisma.project.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        description: dto.description,
        customerId: dto.customerId || null,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        members: { create: [{ userId: tenant.userId, role: 'LEAD' }] },
      },
    });
  }

  async list(tenant: TenantContext, query: { status?: string; projectId?: string; priority?: string }) {
    const scopeWhere = buildRecordScopeFilter(tenant, 'assignedToUserId');
    return this.prisma.task.findMany({
      where: {
        ...scopeWhere,
        deletedAt: null,
        ...(query.status ? { status: query.status } : {}),
        ...(query.projectId ? { projectId: query.projectId } : {}),
        ...(query.priority ? { priority: query.priority } : {}),
      },
      include: {
        assignedToUser: { select: { id: true, fullName: true } },
        customer: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        subtasks: true,
        comments: { orderBy: { createdAt: 'asc' } },
        dependencies: { include: { dependsOn: { select: { id: true, title: true, status: true } } } },
        _count: { select: { comments: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async create(
    tenant: TenantContext,
    dto: {
      title: string;
      description?: string;
      priority?: string;
      status?: string;
      dueDate?: string | null;
      assignedToUserId?: string | null;
      customerId?: string | null;
      projectId?: string | null;
      departmentId?: string | null;
      billableAmount?: number;
      subtasks?: string[];
    },
  ) {
    const assignee = dto.assignedToUserId || tenant.userId;
    const task = await this.prisma.task.create({
      data: {
        organizationId: tenant.organizationId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority || 'MEDIUM',
        status: dto.status || 'TODO',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        assignedToUserId: assignee,
        customerId: dto.customerId || null,
        projectId: dto.projectId || null,
        departmentId: dto.departmentId || tenant.departmentId,
        billableAmount: dto.billableAmount || 0,
        createdByUserId: tenant.userId,
        ...(dto.subtasks && dto.subtasks.length > 0
          ? { subtasks: { create: dto.subtasks.map((title) => ({ title })) } }
          : {}),
        activities: {
          create: [{ organizationId: tenant.organizationId, actorUserId: tenant.userId, summary: 'Task created' }],
        },
      },
      include: { assignedToUser: { select: { id: true, fullName: true } }, subtasks: true },
    });

    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.TASK_ASSIGNED, task);
    if (assignee !== tenant.userId) {
      await this.queueService.dispatchInAppNotification({
        organizationId: tenant.organizationId,
        userId: assignee,
        type: 'TASK_ASSIGNED',
        title: 'New Task Assigned',
        body: `You were assigned: ${task.title}`,
        linkUrl: '/tasks',
      });
    }
    return task;
  }

  async update(tenant: TenantContext, id: string, dto: Record<string, unknown>) {
    const existing = await this.prisma.task.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Task not found');

    const nextStatus = dto.status ? String(dto.status) : existing.status;
    const completedAt = nextStatus === 'DONE' && existing.status !== 'DONE' ? new Date() : nextStatus !== 'DONE' ? null : existing.completedAt;

    const updated = await this.prisma.task.update({
      where: { id: existing.id },
      data: {
        ...(dto.title !== undefined ? { title: String(dto.title) } : {}),
        ...(dto.description !== undefined ? { description: String(dto.description) } : {}),
        ...(dto.priority !== undefined ? { priority: String(dto.priority) } : {}),
        status: nextStatus,
        completedAt,
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate ? new Date(String(dto.dueDate)) : null } : {}),
        ...(dto.assignedToUserId !== undefined ? { assignedToUserId: dto.assignedToUserId ? String(dto.assignedToUserId) : null } : {}),
      },
      include: { subtasks: true, assignedToUser: { select: { id: true, fullName: true } } },
    });

    if (nextStatus === 'DONE' && existing.status !== 'DONE') {
      this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.TASK_COMPLETED, updated);
    }

    return updated;
  }

  async assign(tenant: TenantContext, id: string, assignedToUserId: string) {
    const updated = await this.update(tenant, id, { assignedToUserId });
    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.TASK_ASSIGNED, updated);
    await this.queueService.dispatchInAppNotification({
      organizationId: tenant.organizationId,
      userId: assignedToUserId,
      type: 'TASK_ASSIGNED',
      title: 'Task Assigned',
      body: `Task "${updated.title}" has been assigned to you.`,
      linkUrl: '/tasks',
    });
    return updated;
  }

  async addComment(tenant: TenantContext, id: string, body: string) {
    const existing = await this.prisma.task.findFirst({
      where: { id, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!existing) throw new NotFoundException('Task not found');
    return this.prisma.taskComment.create({
      data: { organizationId: tenant.organizationId, taskId: existing.id, authorUserId: tenant.userId, body },
    });
  }

  async toggleSubtask(tenant: TenantContext, subtaskId: string, completed: boolean) {
    const sub = await this.prisma.subtask.findUnique({
      where: { id: subtaskId },
      include: { task: true },
    });
    if (!sub || sub.task.organizationId !== tenant.organizationId) {
      throw new NotFoundException('Subtask not found');
    }
    return this.prisma.subtask.update({ where: { id: subtaskId }, data: { completed } });
  }

  async addDependency(tenant: TenantContext, taskId: string, dependsOnTaskId: string) {
    if (taskId === dependsOnTaskId) {
      throw new BadRequestException('A task cannot depend on itself');
    }
    const reverse = await this.prisma.taskDependency.findFirst({
      where: { taskId: dependsOnTaskId, dependsOnTaskId: taskId },
    });
    if (reverse) {
      throw new BadRequestException('Circular task dependency detected');
    }
    const [a, b] = await Promise.all([
      this.prisma.task.findFirst({ where: { id: taskId, organizationId: tenant.organizationId } }),
      this.prisma.task.findFirst({ where: { id: dependsOnTaskId, organizationId: tenant.organizationId } }),
    ]);
    if (!a || !b) throw new NotFoundException('Task not found in organization');
    return this.prisma.taskDependency.create({ data: { taskId, dependsOnTaskId } });
  }

  async getWorkload(tenant: TenantContext) {
    const members = await this.prisma.organizationMembership.findMany({
      where: { organizationId: tenant.organizationId, status: 'ACTIVE' },
      include: { user: { select: { id: true, fullName: true } } },
    });
    const tasks = await this.prisma.task.findMany({
      where: { organizationId: tenant.organizationId, deletedAt: null },
      select: { assignedToUserId: true, status: true, dueDate: true },
    });
    const now = new Date();
    return members.map((m) => {
      const userTasks = tasks.filter((t) => t.assignedToUserId === m.userId);
      return {
        userId: m.userId,
        fullName: m.user.fullName,
        openCount: userTasks.filter((t) => t.status !== 'DONE').length,
        completedCount: userTasks.filter((t) => t.status === 'DONE').length,
        overdueCount: userTasks.filter((t) => t.status !== 'DONE' && t.dueDate && t.dueDate < now).length,
      };
    });
  }
}

