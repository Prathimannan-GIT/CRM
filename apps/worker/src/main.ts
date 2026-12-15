import 'dotenv/config';
import * as crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import * as nodemailer from 'nodemailer';

const prisma = new PrismaClient();

function decryptSecret(cipherText: string): string {
  const parts = cipherText.split(':');
  if (parts.length !== 3) throw new Error('Invalid encrypted payload format');
  const [ivHex, tagHex, dataHex] = parts;
  const rawKey = process.env.ENCRYPTION_KEY || 'zara-dev-default-32-byte-secret-key-change';
  const key = crypto.createHash('sha256').update(rawKey).digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8');
}

async function resolveSmtpForJob(organizationId?: string) {
  if (organizationId) {
    try {
      const orgIntg = await prisma.integration.findFirst({
        where: { organizationId, providerCode: 'SMTP' },
        include: { credentials: true },
      });
      const cfg = (orgIntg?.configJson || {}) as Record<string, unknown>;
      const host = typeof cfg.host === 'string' ? cfg.host.trim() : '';
      if (host) {
        const port = Number(cfg.port || 587);
        const secure = Boolean(cfg.secure) || port === 465;
        const user = typeof cfg.user === 'string' ? cfg.user.trim() : undefined;
        const passCred = orgIntg?.credentials.find((c) => c.keyName === 'pass');
        const pass = passCred ? decryptSecret(passCred.encryptedVal) : undefined;
        const from = (typeof cfg.fromEmail === 'string' && cfg.fromEmail.trim()) || user || 'noreply@zyracrm.app';
        return { host, port, secure, user, pass, from };
      }
    } catch {
      // Fall through to platform/env SMTP
    }
  }

  try {
    const platformCfg = await prisma.platformConfig.findUnique({ where: { key: 'SMTP' } });
    if (platformCfg) {
      const cfg = (platformCfg.valueJson || {}) as Record<string, unknown>;
      const host = typeof cfg.host === 'string' ? cfg.host.trim() : '';
      if (host) {
        const port = Number(cfg.port || 587);
        const secure = Boolean(cfg.secure) || port === 465;
        const user = typeof cfg.user === 'string' ? cfg.user.trim() : undefined;
        const pass = platformCfg.secretEnc ? decryptSecret(platformCfg.secretEnc) : undefined;
        const from = (typeof cfg.fromEmail === 'string' && cfg.fromEmail.trim()) || user || 'noreply@zyracrm.app';
        return { host, port, secure, user, pass, from };
      }
    }
  } catch {
    // Fall through cleanly
  }

  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user || 'noreply@zyracrm.app';
  return { host, port, secure, user, pass, from };
}

async function handleJob(jobName: string, payload: Record<string, unknown>): Promise<{ status?: string } | void> {
  if (jobName === 'send_email') {
    const orgId = payload.organizationId ? String(payload.organizationId) : undefined;
    const smtp = await resolveSmtpForJob(orgId);
    const to = String(payload.to || '');
    const subject = String(payload.subject || '');
    if (!smtp) {
      console.warn(`[ZYRA WORKER] [AWAITING SMTP CONFIG] To=${to} | Subject="${subject}" — configure SMTP in Integrations or Super Admin.`);
      return { status: 'AWAITING_PROVIDER_CONFIG' };
    }

    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass || '' } : undefined,
    });
    const info = await transporter.sendMail({
      from: smtp.from,
      to,
      subject,
      html: String(payload.html || ''),
    });
    console.log(`[ZYRA WORKER] [EMAIL SENT] To=${to} | MessageId=${info.messageId}`);
    return { status: 'SENT' };
  } else if (jobName === 'notify_user' && payload.organizationId && payload.userId) {
    await prisma.systemNotification.create({
      data: {
        organizationId: String(payload.organizationId),
        userId: String(payload.userId),
        type: String(payload.type || 'SYSTEM'),
        title: String(payload.title || 'Notification'),
        body: String(payload.body || ''),
      },
    });
  }
}

async function runMaintenanceSweep() {
  const now = new Date();
  // Mark past-due sent invoices as OVERDUE
  await prisma.invoice.updateMany({
    where: { status: { in: ['SENT', 'PARTIAL'] }, dueDate: { lt: now }, balanceDue: { gt: 0 } },
    data: { status: 'OVERDUE' },
  });
  // Mark past-due active commitments as OVERDUE
  await prisma.customerCommitment.updateMany({
    where: { status: 'ACTIVE', dueDate: { lt: now } },
    data: { status: 'OVERDUE' },
  });
}

async function bootstrap() {
  await prisma.$connect();
  console.log('[ZARA WORKER] Connected to PostgreSQL.');

  if (process.env.REDIS_ENABLED === 'true') {
    const connection = new IORedis(process.env.REDIS_URL || 'redis://127.0.0.1:6379', {
      maxRetriesPerRequest: null,
    });
    const worker = new Worker(
      'zara-crm-jobs',
      async (job) => {
        await handleJob(job.name, job.data as Record<string, unknown>);
      },
      { connection },
    );
    console.log('[ZARA WORKER] BullMQ Redis worker started.');
    void worker;
  } else {
    console.log('[ZARA WORKER] Running PostgreSQL scheduled_jobs poller (REDIS_ENABLED=false).');
    setInterval(async () => {
      try {
        const due = await prisma.scheduledJob.findMany({
          where: { status: 'QUEUED', runAt: { lte: new Date() } },
          take: 15,
        });
        for (const job of due) {
          const claimed = await prisma.scheduledJob.updateMany({
            where: { id: job.id, status: 'QUEUED' },
            data: { status: 'PROCESSING', attempts: { increment: 1 } },
          });
          if (claimed.count === 0) continue;

          try {
            const outcome = await handleJob(job.jobName, {
              ...(job.payload as Record<string, unknown>),
              organizationId: job.organizationId ?? (job.payload as Record<string, unknown>)?.organizationId,
            });
            const awaitingConfig = outcome && outcome.status === 'AWAITING_PROVIDER_CONFIG';
            await prisma.scheduledJob.update({
              where: { id: job.id },
              data: {
                status: awaitingConfig ? 'AWAITING_CONFIG' : 'COMPLETED',
                completedAt: new Date(),
                ...(awaitingConfig ? { lastError: 'SMTP provider not configured yet' } : { lastError: null }),
              },
            });
          } catch (jobErr) {
            const nextAttempts = job.attempts + 1;
            await prisma.scheduledJob.update({
              where: { id: job.id },
              data: {
                status: nextAttempts >= job.maxAttempts ? 'FAILED' : 'QUEUED',
                lastError: jobErr instanceof Error ? jobErr.message : String(jobErr),
                runAt: new Date(Date.now() + 15000),
              },
            });
          }
        }
      } catch (err) {
        console.error('[ZARA WORKER] Poller error:', err);
      }
    }, 5000);
  }

  setInterval(() => {
    runMaintenanceSweep().catch((e) => console.error('[ZARA WORKER] Sweep error:', e));
  }, 60_000);
}

bootstrap().catch((err) => {
  console.error('[ZARA WORKER] Fatal:', err);
  process.exit(1);
});

