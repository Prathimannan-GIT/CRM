import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zyra/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { QueueService } from '../queue/queue.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class WorkflowsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly queueService: QueueService,
  ) {}

  async list(tenant: TenantContext) {
    return this.prisma.workflow.findMany({
      where: { organizationId: tenant.organizationId },
      include: {
        conditions: true,
        actions: { orderBy: { sortOrder: 'asc' } },
        versions: { orderBy: { version: 'desc' }, take: 10 },
        _count: { select: { executions: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async create(
    tenant: TenantContext,
    dto: {
      name: string;
      description?: string;
      triggerType: string;
      entityType: string;
      conditionLogic: 'AND' | 'OR';
      conditions: Array<{ field: string; operator: string; value?: string }>;
      actions: Array<{ type: string; config: Record<string, unknown> }>;
    },
  ) {
    return this.prisma.workflow.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        description: dto.description,
        triggerType: dto.triggerType,
        entityType: dto.entityType || 'LEAD',
        conditionLogic: dto.conditionLogic || 'AND',
        isActive: false,
        currentVersion: 1,
        createdById: tenant.userId,
        triggers: { create: [{ triggerType: dto.triggerType }] },
        conditions: { create: dto.conditions.map((c) => ({ field: c.field, operator: c.operator, value: c.value || '' })) },
        actions: {
          create: dto.actions.map((a, idx) => ({ sortOrder: idx, actionType: a.type, configJson: a.config as object })),
        },
        versions: {
          create: [
            {
              version: 1,
              definition: dto as unknown as object,
              changeNote: 'Initial workflow version',
              createdById: tenant.userId,
            },
          ],
        },
      },
      include: { conditions: true, actions: true, versions: true },
    });
  }

  async update(
    tenant: TenantContext,
    id: string,
    dto: {
      name?: string;
      description?: string;
      conditionLogic?: 'AND' | 'OR';
      conditions?: Array<{ field: string; operator: string; value?: string }>;
      actions?: Array<{ type: string; config: Record<string, unknown> }>;
      changeNote?: string;
    },
  ) {
    const existing = await this.prisma.workflow.findFirst({
      where: { id, organizationId: tenant.organizationId },
      include: { conditions: true, actions: true },
    });
    if (!existing) throw new NotFoundException('Workflow not found');

    const nextVer = existing.currentVersion + 1;
    return this.prisma.$transaction(async (tx) => {
      if (dto.conditions) {
        await tx.workflowCondition.deleteMany({ where: { workflowId: id } });
        await tx.workflowCondition.createMany({
          data: dto.conditions.map((c) => ({ workflowId: id, field: c.field, operator: c.operator, value: c.value || '' })),
        });
      }
      if (dto.actions) {
        await tx.workflowAction.deleteMany({ where: { workflowId: id } });
        await tx.workflowAction.createMany({
          data: dto.actions.map((a, idx) => ({
            workflowId: id,
            sortOrder: idx,
            actionType: a.type,
            configJson: a.config as object,
          })),
        });
      }
      const updated = await tx.workflow.update({
        where: { id },
        data: {
          ...(dto.name ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.conditionLogic ? { conditionLogic: dto.conditionLogic } : {}),
          currentVersion: nextVer,
        },
        include: { conditions: true, actions: true },
      });
      await tx.workflowVersion.create({
        data: {
          workflowId: id,
          version: nextVer,
          definition: updated as unknown as object,
          changeNote: dto.changeNote || `Updated to version ${nextVer}`,
          createdById: tenant.userId,
        },
      });
      return updated;
    });
  }

  async setActive(tenant: TenantContext, id: string, active: boolean) {
    const wf = await this.prisma.workflow.findFirst({ where: { id, organizationId: tenant.organizationId } });
    if (!wf) throw new NotFoundException('Workflow not found');
    return this.prisma.workflow.update({ where: { id }, data: { isActive: active } });
  }

  private evaluateCondition(fieldVal: unknown, operator: string, target: string): boolean {
    const strVal = fieldVal === null || fieldVal === undefined ? '' : String(fieldVal);
    switch (operator) {
      case 'EQUALS':
        return strVal.toLowerCase() === target.toLowerCase();
      case 'NOT_EQUALS':
        return strVal.toLowerCase() !== target.toLowerCase();
      case 'GREATER_THAN':
        return Number(fieldVal) > Number(target);
      case 'LESS_THAN':
        return Number(fieldVal) < Number(target);
      case 'CONTAINS':
        return strVal.toLowerCase().includes(target.toLowerCase());
      case 'IS_EMPTY':
        return strVal.trim().length === 0;
      default:
        return true;
    }
  }

  async executeWorkflow(
    tenant: TenantContext,
    workflowId: string,
    payload: Record<string, unknown>,
    options: { isTestMode?: boolean; depth?: number } = {},
  ) {
    const depth = options.depth ?? 0;
    if (depth > 10) {
      throw new BadRequestException('Workflow loop protection triggered (max recursion depth 10 exceeded)');
    }

    const wf = await this.prisma.workflow.findFirst({
      where: { id: workflowId, organizationId: tenant.organizationId },
      include: { conditions: true, actions: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!wf) throw new NotFoundException('Workflow not found');

    const isTest = Boolean(options.isTestMode);
    const execution = await this.prisma.workflowExecution.create({
      data: {
        organizationId: tenant.organizationId,
        workflowId: wf.id,
        status: 'RUNNING',
        isTestMode: isTest,
        depth,
        triggerPayload: payload as object,
      },
    });

    try {
      const results = wf.conditions.map((c) => this.evaluateCondition(payload[c.field], c.operator, c.value));
      const passed =
        wf.conditions.length === 0
          ? true
          : wf.conditionLogic === 'OR'
            ? results.some(Boolean)
            : results.every(Boolean);

      await this.prisma.workflowExecutionLog.create({
        data: {
          executionId: execution.id,
          level: 'INFO',
          stepName: 'Condition Evaluation',
          message: passed ? 'All workflow conditions matched' : 'Workflow conditions did not match; actions skipped',
          beforeState: payload as object,
          afterState: { conditionsPassed: passed } as object,
        },
      });

      if (passed) {
        for (const action of wf.actions) {
          const cfg = action.configJson as Record<string, unknown>;
          if (!isTest) {
            if (action.actionType === 'CREATE_TASK') {
              await this.prisma.task.create({
                data: {
                  organizationId: tenant.organizationId,
                  title: String(cfg.title || `Automated task from ${wf.name}`),
                  priority: String(cfg.priority || 'MEDIUM'),
                  assignedToUserId: tenant.userId,
                  createdByUserId: tenant.userId,
                },
              });
            } else if (action.actionType === 'SEND_NOTIFICATION') {
              await this.queueService.dispatchInAppNotification({
                organizationId: tenant.organizationId,
                userId: tenant.userId,
                type: 'WORKFLOW_ACTION',
                title: String(cfg.title || wf.name),
                body: String(cfg.body || 'Automated workflow alert triggered.'),
              });
            } else if (action.actionType === 'SEND_EMAIL') {
              const target = String(cfg.to || payload.email || '');
              if (target) {
                await this.queueService.deliverEmail(
                  target,
                  String(cfg.title || wf.name),
                  `<p>${String(cfg.body || 'Automated workflow email from Zyra CRM.')}</p>`,
                  {
                    organizationId: tenant.organizationId,
                    throwOnError: false,
                    recordLog: true,
                    source: `workflow:${wf.name}`,
                  },
                );
              }
            }
          }
          await this.prisma.workflowExecutionLog.create({
            data: {
              executionId: execution.id,
              level: 'INFO',
              stepName: `Action: ${action.actionType}`,
              message: isTest
                ? `[TEST MODE] Simulated ${action.actionType} without external side effects`
                : `Executed ${action.actionType} successfully`,
              beforeState: payload as object,
              afterState: { actionType: action.actionType, config: cfg, testMode: isTest } as object,
            },
          });
        }
      }

      const completed = await this.prisma.workflowExecution.update({
        where: { id: execution.id },
        data: { status: isTest ? 'TEST_MODE' : 'SUCCEEDED', completedAt: new Date() },
        include: { logs: { orderBy: { createdAt: 'asc' } } },
      });

      this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.WORKFLOW_COMPLETED, {
        workflowId: wf.id,
        executionId: completed.id,
        status: completed.status,
      });

      return completed;
    } catch (err) {
      return this.prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: 'FAILED',
          errorMessage: err instanceof Error ? err.message : String(err),
          completedAt: new Date(),
        },
        include: { logs: true },
      });
    }
  }

  async listExecutions(tenant: TenantContext, workflowId: string) {
    return this.prisma.workflowExecution.findMany({
      where: { organizationId: tenant.organizationId, workflowId },
      include: { logs: { orderBy: { createdAt: 'asc' } } },
      orderBy: { startedAt: 'desc' },
      take: 30,
    });
  }

  // Signature Feature 08: Workflow Time Machine
  async replayWorkflow(
    tenant: TenantContext,
    workflowId: string,
    dto: { samplePayload?: Record<string, unknown>; sandboxMode?: boolean },
  ) {
    const wf = await this.prisma.workflow.findFirst({
      where: { id: workflowId, organizationId: tenant.organizationId },
      include: { conditions: true, actions: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!wf) throw new NotFoundException('Workflow not found');

    const sample = dto.samplePayload || { estimatedValue: 25000, statusCode: 'NEW', source: 'Website' };
    const sandbox = dto.sandboxMode !== false;

    const session = await this.prisma.workflowReplaySession.create({
      data: {
        organizationId: tenant.organizationId,
        workflowId: wf.id,
        workflowVer: wf.currentVersion,
        sandboxMode: sandbox,
        triggeredById: tenant.userId,
        status: 'COMPLETED',
      },
    });

    const events = [];
    let currentState = { ...sample };
    for (let i = 0; i < wf.actions.length; i++) {
      const act = wf.actions[i];
      const nextState = {
        ...currentState,
        [`step_${i + 1}_${act.actionType}`]: sandbox ? 'SIMULATED_SANDBOX' : 'EXECUTED',
      };
      events.push(
        await this.prisma.workflowReplayEvent.create({
          data: {
            sessionId: session.id,
            stepIndex: i + 1,
            stepName: act.actionType,
            beforeJson: currentState as object,
            afterJson: nextState as object,
            outcome: sandbox ? 'SANDBOX_SIMULATED' : 'REPLAYED',
          },
        }),
      );
      currentState = nextState;
    }

    return { session, events };
  }

  async rollbackWorkflow(tenant: TenantContext, workflowId: string, version: number) {
    const targetVer = await this.prisma.workflowVersion.findFirst({
      where: { workflowId, version, workflow: { organizationId: tenant.organizationId } },
    });
    if (!targetVer) throw new NotFoundException(`Workflow version v${version} not found`);

    const def = targetVer.definition as Record<string, unknown>;
    return this.update(tenant, workflowId, {
      name: typeof def.name === 'string' ? def.name : undefined,
      description: typeof def.description === 'string' ? def.description : undefined,
      changeNote: `Rolled back to v${version}`,
    });
  }
}

