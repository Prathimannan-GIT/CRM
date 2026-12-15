import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SOCKET_EVENTS } from '@zara/shared-types';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private redisConn: IORedis | null = null;
  private mainQueue: Queue | null = null;
  private worker: Worker | null = null;
  private localTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async onModuleInit() {
    const redisEnabled = process.env.REDIS_ENABLED === 'true';
    if (redisEnabled) {
      try {
        this.redisConn = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
          maxRetriesPerRequest: null,
        });
        this.mainQueue = new Queue('zara-crm-jobs', { connection: this.redisConn });
        this.worker = new Worker(
          'zara-crm-jobs',
          async (job) => {
            await this.processJobPayload(job.name, job.data as Record<string, unknown>);
          },
          { connection: this.redisConn },
        );
        this.logger.log('BullMQ + Redis queue engine initialized.');
      } catch (err) {
        this.logger.warn(`Redis unavailable (${String(err)}). Falling back to PostgreSQL durable job runner.`);
        this.startLocalDurablePolling();
      }
    } else {
      this.logger.log('REDIS_ENABLED=false: using PostgreSQL durable job dispatcher.');
      this.startLocalDurablePolling();
    }
  }

  async onModuleDestroy() {
    if (this.localTimer) clearInterval(this.localTimer);
    if (this.worker) await this.worker.close();
    if (this.mainQueue) await this.mainQueue.close();
    if (this.redisConn) await this.redisConn.quit();
  }

  private startLocalDurablePolling() {
    if (process.env.NODE_ENV === 'test') return;
    this.localTimer = setInterval(() => {
      this.drainPendingLocalJobs().catch((e) => this.logger.error(e));
    }, 5000);
  }

  async enqueueJob(params: {
    organizationId?: string | null;
    queueName: string;
    jobName: string;
    payload: Record<string, unknown>;
    idempotencyKey?: string;
    runAt?: Date;
  }) {
    if (params.idempotencyKey) {
      const existing = await this.prisma.scheduledJob.findUnique({
        where: { idempotencyKey: params.idempotencyKey },
      });
      if (existing) return existing;
    }

    const record = await this.prisma.scheduledJob.create({
      data: {
        organizationId: params.organizationId ?? null,
        queueName: params.queueName,
        jobName: params.jobName,
        idempotencyKey: params.idempotencyKey,
        payload: params.payload as object,
        runAt: params.runAt ?? new Date(),
        status: 'QUEUED',
      },
    });

    if (this.mainQueue) {
      await this.mainQueue.add(
        params.jobName,
        { scheduledJobId: record.id, ...params.payload },
        {
          jobId: params.idempotencyKey || record.id,
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
        },
      );
    } else if (!params.runAt || params.runAt <= new Date()) {
      // Execute immediately in background without blocking request
      setImmediate(() => {
        this.executeLocalJob(record.id).catch((e) => this.logger.error(e));
      });
    }

    return record;
  }

  async drainPendingLocalJobs() {
    const due = await this.prisma.scheduledJob.findMany({
      where: { status: 'QUEUED', runAt: { lte: new Date() } },
      take: 15,
      orderBy: { runAt: 'asc' },
    });
    for (const job of due) {
      await this.executeLocalJob(job.id);
    }
  }

  private async executeLocalJob(jobId: string) {
    const claimed = await this.prisma.scheduledJob.updateMany({
      where: { id: jobId, status: 'QUEUED' },
      data: { status: 'PROCESSING', attempts: { increment: 1 } },
    });
    if (claimed.count === 0) return;

    const job = await this.prisma.scheduledJob.findUnique({ where: { id: jobId } });
    if (!job) return;

    try {
      await this.processJobPayload(job.jobName, job.payload as Record<string, unknown>);
      await this.prisma.scheduledJob.update({
        where: { id: job.id },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
    } catch (err) {
      await this.prisma.scheduledJob.update({
        where: { id: job.id },
        data: {
          status: job.attempts >= job.maxAttempts ? 'FAILED' : 'QUEUED',
          lastError: err instanceof Error ? err.message : String(err),
          runAt: new Date(Date.now() + 15000),
        },
      });
    }
  }

  private async processJobPayload(jobName: string, payload: Record<string, unknown>) {
    if (jobName === 'send_email') {
      await this.deliverEmail(
        String(payload.to || ''),
        String(payload.subject || ''),
        String(payload.html || ''),
      );
    } else if (jobName === 'notify_user') {
      await this.dispatchInAppNotification({
        organizationId: String(payload.organizationId),
        userId: String(payload.userId),
        type: String(payload.type || 'SYSTEM'),
        title: String(payload.title || 'Notification'),
        body: String(payload.body || ''),
        linkUrl: payload.linkUrl ? String(payload.linkUrl) : undefined,
      });
    }
  }

  async dispatchInAppNotification(params: {
    organizationId: string;
    userId: string;
    type: string;
    title: string;
    body: string;
    linkUrl?: string;
    channel?: string;
  }) {
    const notif = await this.prisma.systemNotification.create({
      data: {
        organizationId: params.organizationId,
        userId: params.userId,
        type: params.type,
        channel: params.channel || 'IN_APP',
        title: params.title,
        body: params.body,
        linkUrl: params.linkUrl,
        deliveryStatus: 'DELIVERED',
      },
    });
    this.realtime.emitToUser(params.userId, SOCKET_EVENTS.NOTIFICATION_CREATED, notif);
    return notif;
  }

  isEmailConfigured(): boolean {
    return Boolean(process.env.SMTP_HOST?.trim());
  }

  async deliverEmail(to: string, subject: string, html: string): Promise<{ status: string; providerId?: string }> {
    const host = process.env.SMTP_HOST?.trim();
    if (!host) {
      this.logger.warn(
        `[SANDBOX EMAIL] To=${to} | Subject="${subject}" — SMTP_HOST is not configured; email was not sent.`,
      );
      return { status: 'AWAITING_PROVIDER_CONFIG' };
    }

    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    const from = process.env.SMTP_FROM?.trim() || user || 'noreply@zaracrm.local';

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass: pass || '' } : undefined,
    });

    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });
      this.logger.log(`[EMAIL SENT] To=${to} | MessageId=${info.messageId}`);
      return { status: 'SENT', providerId: info.messageId };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`[EMAIL FAILED] To=${to} | Subject="${subject}" | Error=${message}`);
      throw err;
    }
  }
}

