import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import * as nodemailer from 'nodemailer';

const prisma = new PrismaClient();

async function handleJob(jobName: string, payload: Record<string, unknown>) {
  if (jobName === 'send_email') {
    const host = process.env.SMTP_HOST?.trim();
    const to = String(payload.to || '');
    const subject = String(payload.subject || '');
    if (!host) {
      console.warn(`[ZARA WORKER] [SANDBOX EMAIL] To=${to} | Subject="${subject}" — SMTP_HOST not configured.`);
      return;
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
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      html: String(payload.html || ''),
    });
    console.log(`[ZARA WORKER] [EMAIL SENT] To=${to} | MessageId=${info.messageId}`);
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
            await handleJob(job.jobName, job.payload as Record<string, unknown>);
            await prisma.scheduledJob.update({
              where: { id: job.id },
              data: { status: 'COMPLETED', completedAt: new Date() },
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

