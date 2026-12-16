import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SOCKET_EVENTS } from '@zyra/shared-types';
import { decryptSecret } from '../common/security/crypto.util';

export type MailTransportType = 'SMTP' | 'BREVO_API' | 'RESEND_API';

export interface SmtpResolvedConfig {
  transport: MailTransportType;
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  source: 'ORGANIZATION_INTEGRATION' | 'PLATFORM_SETTINGS' | 'ENVIRONMENT';
}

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
        this.mainQueue = new Queue('zyra-crm-jobs', { connection: this.redisConn });
        this.worker = new Worker(
          'zyra-crm-jobs',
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
      const outcome = await this.processJobPayload(job.jobName, {
        ...(job.payload as Record<string, unknown>),
        organizationId: job.organizationId ?? (job.payload as Record<string, unknown>)?.organizationId,
      });
      const awaitingConfig =
        outcome && typeof outcome === 'object' && 'status' in outcome && outcome.status === 'AWAITING_PROVIDER_CONFIG';
      await this.prisma.scheduledJob.update({
        where: { id: job.id },
        data: {
          status: awaitingConfig ? 'AWAITING_CONFIG' : 'COMPLETED',
          completedAt: new Date(),
          ...(awaitingConfig ? { lastError: 'SMTP provider not configured yet' } : { lastError: null }),
        },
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
      return this.deliverEmail(
        String(payload.to || ''),
        String(payload.subject || ''),
        String(payload.html || ''),
        { organizationId: payload.organizationId ? String(payload.organizationId) : undefined },
      );
    } else if (jobName === 'notify_user') {
      return this.dispatchInAppNotification({
        organizationId: String(payload.organizationId),
        userId: String(payload.userId),
        type: String(payload.type || 'SYSTEM'),
        title: String(payload.title || 'Notification'),
        body: String(payload.body || ''),
        linkUrl: payload.linkUrl ? String(payload.linkUrl) : undefined,
      });
    }
    return undefined;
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

  private inferTransport(rawTransport: unknown, host?: string): MailTransportType {
    const h = (host || '').trim().toLowerCase();
    if (rawTransport === 'BREVO_API' || h === 'api.brevo.com') return 'BREVO_API';
    if (rawTransport === 'RESEND_API' || h === 'api.resend.com') return 'RESEND_API';
    return 'SMTP';
  }

  private extractMailConfig(
    cfg: Record<string, unknown>,
    pass: string | undefined,
    source: SmtpResolvedConfig['source'],
  ): SmtpResolvedConfig | null {
    const rawHost = typeof cfg.host === 'string' ? cfg.host.trim() : '';
    const transport = this.inferTransport(cfg.transport, rawHost);
    const host = rawHost || (transport === 'BREVO_API' ? 'api.brevo.com' : transport === 'RESEND_API' ? 'api.resend.com' : '');
    if (transport === 'SMTP' && !host) return null;
    if (transport !== 'SMTP' && !pass) return null;

    const port = transport === 'SMTP' ? Number(cfg.port || 587) : 443;
    const secure = transport === 'SMTP' ? Boolean(cfg.secure) || port === 465 : true;
    const user = typeof cfg.user === 'string' ? cfg.user.trim() : undefined;
    const from = (typeof cfg.fromEmail === 'string' && cfg.fromEmail.trim()) || user || 'noreply@zyracrm.app';
    return { transport, host, port, secure, user, pass, from, source };
  }

  async resolveSmtpConfig(organizationId?: string): Promise<SmtpResolvedConfig | null> {
    if (organizationId) {
      try {
        const orgIntg = await this.prisma.integration.findFirst({
          where: { organizationId, providerCode: 'SMTP' },
          include: { credentials: true },
        });
        const cfg = (orgIntg?.configJson || {}) as Record<string, unknown>;
        const passCred = orgIntg?.credentials.find((c) => c.keyName === 'pass');
        const pass = passCred ? decryptSecret(passCred.encryptedVal) : undefined;
        const resolvedOrg = this.extractMailConfig(cfg, pass, 'ORGANIZATION_INTEGRATION');
        if (resolvedOrg) return resolvedOrg;
      } catch (err) {
        this.logger.warn(`Failed reading org SMTP integration: ${String(err)}`);
      }
    }

    try {
      const platformCfg = await this.prisma.platformConfig.findUnique({ where: { key: 'SMTP' } });
      if (platformCfg) {
        const cfg = (platformCfg.valueJson || {}) as Record<string, unknown>;
        const pass = platformCfg.secretEnc ? decryptSecret(platformCfg.secretEnc) : undefined;
        const resolvedPlatform = this.extractMailConfig(cfg, pass, 'PLATFORM_SETTINGS');
        if (resolvedPlatform) return resolvedPlatform;
      }
    } catch {
      // Fall through cleanly if platform_configs is unavailable in minimal mocks
    }

    const envHost = process.env.SMTP_HOST?.trim();
    if (envHost) {
      const port = Number(process.env.SMTP_PORT || 587);
      const secure = process.env.SMTP_SECURE === 'true' || port === 465;
      const user = process.env.SMTP_USER?.trim();
      const pass = process.env.SMTP_PASS?.trim();
      const from = process.env.SMTP_FROM?.trim() || user || 'noreply@zyracrm.app';
      return {
        transport: this.inferTransport(undefined, envHost),
        host: envHost,
        port,
        secure,
        user,
        pass,
        from,
        source: 'ENVIRONMENT',
      };
    }

    if (process.env.BREVO_API_KEY?.trim()) {
      return {
        transport: 'BREVO_API',
        host: 'api.brevo.com',
        port: 443,
        secure: true,
        pass: process.env.BREVO_API_KEY.trim(),
        from: process.env.SMTP_FROM?.trim() || 'noreply@zyracrm.app',
        source: 'ENVIRONMENT',
      };
    }

    if (process.env.RESEND_API_KEY?.trim()) {
      return {
        transport: 'RESEND_API',
        host: 'api.resend.com',
        port: 443,
        secure: true,
        pass: process.env.RESEND_API_KEY.trim(),
        from: process.env.SMTP_FROM?.trim() || 'onboarding@resend.dev',
        source: 'ENVIRONMENT',
      };
    }

    return null;
  }

  isEmailConfigured(): boolean {
    return Boolean(
      process.env.SMTP_HOST?.trim() || process.env.BREVO_API_KEY?.trim() || process.env.RESEND_API_KEY?.trim(),
    );
  }

  async isEmailConfiguredAsync(organizationId?: string): Promise<boolean> {
    return Boolean(await this.resolveSmtpConfig(organizationId));
  }

  private async sendViaProvider(
    config: SmtpResolvedConfig,
    to: string,
    subject: string,
    html: string,
  ): Promise<string> {
    if (config.transport === 'BREVO_API') {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': config.pass || '',
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Zyra CRM', email: config.from },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const json = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string; code?: string };
      if (!res.ok) {
        throw new Error(`Brevo API error (${res.status}): ${json.message || json.code || 'Request rejected'}`);
      }
      return json.messageId || `brevo-${Date.now()}`;
    }

    if (config.transport === 'RESEND_API') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.pass || ''}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: config.from,
          to: [to],
          subject,
          html,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
      if (!res.ok) {
        throw new Error(`Resend API error (${res.status}): ${json.message || json.name || 'Request rejected'}`);
      }
      return json.id || `resend-${Date.now()}`;
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass || '' } : undefined,
      connectionTimeout: 12000,
      greetingTimeout: 12000,
    });
    const info = await transporter.sendMail({
      from: config.from,
      to,
      subject,
      html,
    });
    return info.messageId;
  }

  async deliverEmail(
    to: string,
    subject: string,
    html: string,
    options?: {
      organizationId?: string;
      explicitConfig?: {
        transport?: MailTransportType;
        host?: string;
        port?: number;
        secure?: boolean;
        user?: string;
        pass?: string;
        fromEmail?: string;
      };
      throwOnError?: boolean;
      recordLog?: boolean;
      source?: string;
    },
  ): Promise<{ status: string; providerId?: string; error?: string }> {
    const savedConfig = await this.resolveSmtpConfig(options?.organizationId);
    let mailCfg: SmtpResolvedConfig | null = null;
    if (options?.explicitConfig && (options.explicitConfig.host?.trim() || options.explicitConfig.transport)) {
      const ec = options.explicitConfig;
      const transport = this.inferTransport(ec.transport, ec.host);
      const host =
        ec.host?.trim() ||
        (transport === 'BREVO_API' ? 'api.brevo.com' : transport === 'RESEND_API' ? 'api.resend.com' : '');
      const port = transport === 'SMTP' ? Number(ec.port || 587) : 443;
      const pass = ec.pass?.trim() || savedConfig?.pass;
      if (host || (transport !== 'SMTP' && pass)) {
        mailCfg = {
          transport,
          host,
          port,
          secure: transport === 'SMTP' ? Boolean(ec.secure) || port === 465 : true,
          user: ec.user?.trim(),
          pass,
          from: ec.fromEmail?.trim() || ec.user?.trim() || savedConfig?.from || 'noreply@zyracrm.app',
          source: 'ORGANIZATION_INTEGRATION',
        };
      }
    } else {
      mailCfg = savedConfig;
    }

    if (!mailCfg) {
      this.logger.warn(
        `[SANDBOX EMAIL] To=${to} | Subject="${subject}" — Mail provider not configured; email queued as awaiting config.`,
      );
      if (options?.recordLog) {
        await this.prisma.scheduledJob.create({
          data: {
            organizationId: options.organizationId ?? null,
            queueName: 'mail',
            jobName: 'send_email',
            status: 'AWAITING_CONFIG',
            payload: { to, subject, source: options.source || 'direct' },
            lastError: 'Mail provider not configured (connect Brevo API, Resend API, or SMTP in Integrations or Super Admin)',
            completedAt: new Date(),
          },
        }).catch(() => {});
      }
      return {
        status: 'AWAITING_PROVIDER_CONFIG',
        error: 'Mail provider not configured yet — connect Brevo API, Resend API, or SMTP under Integrations -> Configure Live Mail (or Platform Admin)',
      };
    }

    try {
      const messageId = await this.sendViaProvider(mailCfg, to, subject, html);
      this.logger.log(`[EMAIL SENT via ${mailCfg.transport}/${mailCfg.source}] To=${to} | MessageId=${messageId}`);
      if (options?.recordLog) {
        await this.prisma.scheduledJob.create({
          data: {
            organizationId: options.organizationId ?? null,
            queueName: 'mail',
            jobName: 'send_email',
            status: 'SENT',
            payload: { to, subject, messageId, source: options.source || 'direct' },
            completedAt: new Date(),
          },
        }).catch(() => {});
      }
      return { status: 'SENT', providerId: messageId };
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      const isPortTimeout =
        mailCfg.transport === 'SMTP' && /timeout|ETIMEDOUT|ECONNREFUSED|greeting never received/i.test(rawMessage);
      const message = isPortTimeout
        ? `${rawMessage} (Note: Render free servers block SMTP ports 465/587 — switch provider to Brevo API or Resend API over HTTPS Port 443 in Integrations or Super Admin)`
        : rawMessage;
      this.logger.error(`[EMAIL FAILED via ${mailCfg.transport}/${mailCfg.source}] To=${to} | Subject="${subject}" | Error=${message}`);
      if (options?.recordLog) {
        await this.prisma.scheduledJob.create({
          data: {
            organizationId: options.organizationId ?? null,
            queueName: 'mail',
            jobName: 'send_email',
            status: 'FAILED',
            payload: { to, subject, source: options.source || 'direct' },
            lastError: message,
            completedAt: new Date(),
          },
        }).catch(() => {});
      }
      if (options?.throwOnError === false) {
        return { status: 'FAILED', error: message };
      }
      throw err;
    }
  }
}

