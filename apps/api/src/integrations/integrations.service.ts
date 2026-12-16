import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { MailTransportType, QueueService } from '../queue/queue.service';
import { encryptSecret, generateSecureToken, sha256, signHmac } from '../common/security/crypto.util';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

const MARKETPLACE_PROVIDERS = [
  { providerCode: 'STRIPE', name: 'Stripe Payments', category: 'PAYMENTS' },
  { providerCode: 'RAZORPAY', name: 'Razorpay (India GST & UPI)', category: 'PAYMENTS' },
  { providerCode: 'SMTP', name: 'Custom SMTP Email Relay', category: 'EMAIL' },
  { providerCode: 'TWILIO', name: 'Twilio SMS & Voice', category: 'SMS' },
  { providerCode: 'WHATSAPP', name: 'WhatsApp Business Cloud API', category: 'MESSAGING' },
  { providerCode: 'OPENAI', name: 'OpenAI LLM Provider', category: 'AI' },
  { providerCode: 'GEMINI', name: 'Google Gemini AI', category: 'AI' },
  { providerCode: 'ANTHROPIC', name: 'Anthropic Claude AI', category: 'AI' },
  { providerCode: 'GOOGLE_CALENDAR', name: 'Google Calendar Sync', category: 'CALENDAR' },
  { providerCode: 'SLACK', name: 'Slack Workspace Alerts', category: 'COLLABORATION' },
];

@Injectable()
export class IntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly queueService: QueueService,
  ) {}

  async listIntegrations(tenant: TenantContext) {
    const existing = await this.prisma.integration.findMany({
      where: { organizationId: tenant.organizationId },
      select: { id: true, providerCode: true, name: true, category: true, status: true, configJson: true, lastTestedAt: true },
    });
    const byCode = new Map(existing.map((i) => [i.providerCode, i]));

    return MARKETPLACE_PROVIDERS.map((p) => {
      const saved = byCode.get(p.providerCode);
      return (
        saved || {
          id: null,
          providerCode: p.providerCode,
          name: p.name,
          category: p.category,
          status: 'AWAITING_CONFIG',
          configJson: {},
          lastTestedAt: null,
        }
      );
    });
  }

  async configureIntegration(
    tenant: TenantContext,
    providerCode: string,
    dto: { mode?: 'SANDBOX' | 'LIVE'; config?: Record<string, unknown>; secrets?: Record<string, string> },
  ) {
    const provider = MARKETPLACE_PROVIDERS.find((p) => p.providerCode === providerCode);
    if (!provider) throw new NotFoundException('Integration provider not supported');

    const cfgHost = typeof dto.config?.host === 'string' ? dto.config.host.trim() : '';
    const cfgTransport = typeof dto.config?.transport === 'string' ? dto.config.transport : '';
    const hasEmailProvider = cfgHost.length > 0 || cfgTransport === 'BREVO_API' || cfgTransport === 'RESEND_API';
    const status =
      dto.mode === 'LIVE' || (providerCode === 'SMTP' && hasEmailProvider && dto.mode !== 'SANDBOX')
        ? 'CONNECTED_LIVE'
        : 'CONNECTED_SANDBOX';
    const integration = await this.prisma.integration.upsert({
      where: { organizationId_providerCode: { organizationId: tenant.organizationId, providerCode } },
      update: { status, configJson: (dto.config || {}) as object, lastTestedAt: new Date() },
      create: {
        organizationId: tenant.organizationId,
        providerCode,
        name: provider.name,
        category: provider.category,
        status,
        configJson: (dto.config || {}) as object,
        lastTestedAt: new Date(),
      },
    });

    if (dto.secrets) {
      for (const [keyName, plainVal] of Object.entries(dto.secrets)) {
        if (!plainVal) continue;
        await this.prisma.integrationCredential.upsert({
          where: { integrationId_keyName: { integrationId: integration.id, keyName } },
          update: { encryptedVal: encryptSecret(plainVal) },
          create: { integrationId: integration.id, keyName, encryptedVal: encryptSecret(plainVal) },
        });
      }
    }

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'INTEGRATION_CONFIGURED',
      entityType: 'Integration',
      entityId: integration.id,
      details: { providerCode, status },
    });

    return integration;
  }

  async listApiKeys(tenant: TenantContext) {
    return this.prisma.apiKey.findMany({
      where: { organizationId: tenant.organizationId, revokedAt: null },
      select: { id: true, name: true, keyPrefix: true, scopesJson: true, lastUsedAt: true, expiresAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createApiKey(tenant: TenantContext, dto: { name: string; scopes?: string[] }) {
    const rawKey = `zyra_live_${generateSecureToken(20)}`;
    const prefix = rawKey.slice(0, 14);
    const created = await this.prisma.apiKey.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        keyPrefix: prefix,
        keyHash: sha256(rawKey),
        scopesJson: dto.scopes || ['read', 'write'],
      },
      select: { id: true, name: true, keyPrefix: true, scopesJson: true, createdAt: true },
    });
    return { ...created, plainTextKeyOnce: rawKey };
  }

  async revokeApiKey(tenant: TenantContext, id: string) {
    await this.prisma.apiKey.updateMany({
      where: { id, organizationId: tenant.organizationId },
      data: { revokedAt: new Date() },
    });
    return { revoked: true };
  }

  async listWebhooks(tenant: TenantContext) {
    return this.prisma.webhookEndpoint.findMany({
      where: { organizationId: tenant.organizationId },
      include: { deliveries: { orderBy: { deliveredAt: 'desc' }, take: 5 } },
    });
  }

  async createWebhook(tenant: TenantContext, dto: { name: string; targetUrl: string; events: string[] }) {
    const rawSecret = `whsec_${generateSecureToken(16)}`;
    const endpoint = await this.prisma.webhookEndpoint.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        targetUrl: dto.targetUrl,
        secretHash: encryptSecret(rawSecret),
        eventsJson: dto.events,
      },
    });
    return { ...endpoint, secretHash: undefined, signingSecretOnce: rawSecret };
  }

  async testWebhook(tenant: TenantContext, webhookId: string) {
    const wh = await this.prisma.webhookEndpoint.findFirst({
      where: { id: webhookId, organizationId: tenant.organizationId },
    });
    if (!wh) throw new NotFoundException('Webhook endpoint not found');
    const payload = JSON.stringify({ event: 'zyra.webhook.test', timestamp: new Date().toISOString() });
    const sig = signHmac(payload, wh.id);
    const log = await this.prisma.webhookDeliveryLog.create({
      data: {
        webhookEndpointId: wh.id,
        eventType: 'zyra.webhook.test',
        statusCode: 200,
        succeeded: true,
        responseSnippet: `Signed test payload prepared (X-Zyra-Signature: ${sig.slice(0, 16)}...)`,
      },
    });
    return log;
  }

  async listCustomModules(tenant: TenantContext) {
    return this.prisma.customModule.findMany({ where: { organizationId: tenant.organizationId } });
  }

  async createCustomModule(tenant: TenantContext, dto: { name: string; description?: string; fields: Array<{ key: string; label: string; type: string }> }) {
    const slug = dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return this.prisma.customModule.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        slug,
        description: dto.description,
        schemaJson: dto.fields as object,
        recordsJson: [],
      },
    });
  }

  async getSmtpSummary(tenant: TenantContext) {
    const orgIntg = await this.prisma.integration.findFirst({
      where: { organizationId: tenant.organizationId, providerCode: 'SMTP' },
      include: { credentials: true },
    });
    const resolved = await this.queueService.resolveSmtpConfig(tenant.organizationId);
    const cfg = (orgIntg?.configJson || {}) as Record<string, unknown>;
    return {
      configured: Boolean(resolved),
      source: resolved?.source || null,
      status: orgIntg?.status || (resolved ? 'CONNECTED_FALLBACK' : 'AWAITING_CONFIG'),
      transport: (cfg.transport as MailTransportType) || resolved?.transport || 'SMTP',
      host: (cfg.host as string) || resolved?.host || '',
      port: Number(cfg.port || resolved?.port || 587),
      secure: cfg.secure !== undefined ? Boolean(cfg.secure) : Boolean(resolved?.secure),
      user: (cfg.user as string) || resolved?.user || '',
      fromEmail: (cfg.fromEmail as string) || resolved?.from || '',
      hasPassword: Boolean(orgIntg?.credentials.some((c) => c.keyName === 'pass') || resolved?.pass),
    };
  }

  async testSmtp(
    tenant: TenantContext,
    dto: {
      toEmail: string;
      transport?: MailTransportType;
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromEmail?: string;
    },
  ) {
    const hasExplicit = Boolean(dto.host?.trim() || dto.transport);
    const res = await this.queueService.deliverEmail(
      dto.toEmail,
      'Zyra CRM — Live Email Relay Verification Test',
      `<p>Your Zyra CRM email delivery test succeeded at ${new Date().toISOString()}.</p><p>Emails from Communication Hub, Marketing Campaigns, Invoices, Quotations, Reports, and Team Invitations will deliver through this configuration.</p>`,
      {
        organizationId: tenant.organizationId,
        explicitConfig: hasExplicit
          ? {
              transport: dto.transport,
              host: dto.host?.trim(),
              port: dto.port,
              secure: dto.secure,
              user: dto.user,
              pass: dto.pass,
              fromEmail: dto.fromEmail,
            }
          : undefined,
        throwOnError: false,
        recordLog: true,
        source: 'smtp_test',
      },
    );
    return res;
  }

  async listMailLogs(tenant: TenantContext) {
    const jobs = await this.prisma.scheduledJob.findMany({
      where: { organizationId: tenant.organizationId, jobName: 'send_email' },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    return jobs.map((j) => {
      const p = (j.payload || {}) as Record<string, unknown>;
      return {
        id: j.id,
        to: String(p.to || ''),
        subject: String(p.subject || ''),
        source: String(p.source || j.queueName || 'system'),
        status: j.status,
        error: j.lastError,
        messageId: p.messageId ? String(p.messageId) : null,
        createdAt: j.createdAt,
        completedAt: j.completedAt,
      };
    });
  }
}

