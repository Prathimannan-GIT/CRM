import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    organizationId?: string | null;
    actorUserId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    ipAddress?: string;
    details?: Record<string, unknown>;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          organizationId: params.organizationId ?? null,
          actorUserId: params.actorUserId ?? null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId ?? null,
          ipAddress: params.ipAddress,
          detailsJson: (params.details ?? {}) as object,
        },
      });
    } catch {
      // Never crash primary request if audit write fails
    }
  }

  async incrementUsage(organizationId: string, metricKey: string, amount = 1) {
    const now = new Date();
    const periodMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    await this.prisma.usageRecord.upsert({
      where: {
        organizationId_metricKey_periodMonth: {
          organizationId,
          metricKey,
          periodMonth,
        },
      },
      update: { quantity: { increment: amount } },
      create: { organizationId, metricKey, periodMonth, quantity: amount },
    });
  }
}

