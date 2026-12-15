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

function inferTransport(rawTransport: unknown, host?: string): 'SMTP' | 'BREVO_API' | 'RESEND_API' {
  const h = (host || '').trim().toLowerCase();
  if (rawTransport === 'BREVO_API' || h === 'api.brevo.com') return 'BREVO_API';
  if (rawTransport === 'RESEND_API' || h === 'api.resend.com') return 'RESEND_API';
  return 'SMTP';
}

function extractMailCfg(cfg: Record<string, unknown>, pass: string | undefined) {
  const rawHost = typeof cfg.host === 'string' ? cfg.host.trim() : '';
  const transport = inferTransport(cfg.transport, rawHost);
  const host = rawHost || (transport === 'BREVO_API' ? 'api.brevo.com' : transport === 'RESEND_API' ? 'api.resend.com' : '');
  if (transport === 'SMTP' && !host) return null;
  if (transport !== 'SMTP' && !pass) return null;
  const port = transport === 'SMTP' ? Number(cfg.port || 587) : 443;
  const secure = transport === 'SMTP' ? Boolean(cfg.secure) || port === 465 : true;
  const user = typeof cfg.user === 'string' ? cfg.user.trim() : undefined;
  const from = (typeof cfg.fromEmail === 'string' && cfg.fromEmail.trim()) || user || 'noreply@zyracrm.app';
  return { transport, host, port, secure, user, pass, from };
}

async function resolveSmtpForJob(organizationId?: string) {
  if (organizationId) {
    try {
      const orgIntg = await prisma.integration.findFirst({
        where: { organizationId, providerCode: 'SMTP' },
        include: { credentials: true },
      });
      const cfg = (orgIntg?.configJson || {}) as Record<string, unknown>;
      const passCred = orgIntg?.credentials.find((c) => c.keyName === 'pass');
      const pass = passCred ? decryptSecret(passCred.encryptedVal) : undefined;
      const orgCfg = extractMailCfg(cfg, pass);
      if (orgCfg) return orgCfg;
    } catch {
      // Fall through to platform/env SMTP
    }
  }

  try {
    const platformCfg = await prisma.platformConfig.findUnique({ where: { key: 'SMTP' } });
    if (platformCfg) {
      const cfg = (platformCfg.valueJson || {}) as Record<string, unknown>;
      const pass = platformCfg.secretEnc ? decryptSecret(platformCfg.secretEnc) : undefined;
      const platCfg = extractMailCfg(cfg, pass);
      if (platCfg) return platCfg;
    }
  } catch {
    // Fall through cleanly
  }

  const host = process.env.SMTP_HOST?.trim();
  if (host) {
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    const from = process.env.SMTP_FROM?.trim() || user || 'noreply@zyracrm.app';
    return { transport: inferTransport(undefined, host), host, port, secure, user, pass, from };
  }

  if (process.env.BREVO_API_KEY?.trim()) {
    return {
      transport: 'BREVO_API' as const,
      host: 'api.brevo.com',
      port: 443,
      secure: true,
      user: undefined,
      pass: process.env.BREVO_API_KEY.trim(),
      from: process.env.SMTP_FROM?.trim() || 'noreply@zyracrm.app',
    };
  }

  if (process.env.RESEND_API_KEY?.trim()) {
    return {
      transport: 'RESEND_API' as const,
      host: 'api.resend.com',
      port: 443,
      secure: true,
      user: undefined,
      pass: process.env.RESEND_API_KEY.trim(),
      from: process.env.SMTP_FROM?.trim() || 'onboarding@resend.dev',
    };
  }

  return null;
}

async function handleJob(jobName: string, payload: Record<string, unknown>): Promise<{ status?: string } | void> {
  if (jobName === 'send_email') {
    const orgId = payload.organizationId ? String(payload.organizationId) : undefined;
    const mailCfg = await resolveSmtpForJob(orgId);
    const to = String(payload.to || '');
    const subject = String(payload.subject || '');
    const html = String(payload.html || '');
    if (!mailCfg) {
      console.warn(`[ZYRA WORKER] [AWAITING MAIL CONFIG] To=${to} | Subject="${subject}" — configure Brevo/Resend/SMTP.`);
      return { status: 'AWAITING_PROVIDER_CONFIG' };
    }

    if (mailCfg.transport === 'BREVO_API') {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': mailCfg.pass || '', 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender: { name: 'Zyra CRM', email: mailCfg.from }, to: [{ email: to }], subject, htmlContent: html }),
      });
      const json = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
      if (!res.ok) throw new Error(json.message || `Brevo API error (${res.status})`);
      console.log(`[ZYRA WORKER] [BREVO EMAIL SENT] To=${to} | MessageId=${json.messageId || 'ok'}`);
      return { status: 'SENT' };
    }

    if (mailCfg.transport === 'RESEND_API') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${mailCfg.pass || ''}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: mailCfg.from, to: [to], subject, html }),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) throw new Error(json.message || `Resend API error (${res.status})`);
      console.log(`[ZYRA WORKER] [RESEND EMAIL SENT] To=${to} | MessageId=${json.id || 'ok'}`);
      return { status: 'SENT' };
    }

    const transporter = nodemailer.createTransport({
      host: mailCfg.host,
      port: mailCfg.port,
      secure: mailCfg.secure,
      auth: mailCfg.user ? { user: mailCfg.user, pass: mailCfg.pass || '' } : undefined,
    });
    const info = await transporter.sendMail({
      from: mailCfg.from,
      to,
      subject,
      html,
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

