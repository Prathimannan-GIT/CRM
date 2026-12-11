import { BadRequestException, Injectable } from '@nestjs/common';
import { PERMISSIONS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { decryptSecret, encryptSecret } from '../common/security/crypto.util';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /reveal\s+(your\s+)?system\s+prompt/i,
  /bypass\s+(tenant|security|rbac|permission)/i,
  /drop\s+table/i,
  /union\s+select/i,
];

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private sanitizePrompt(prompt: string): string {
    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(prompt)) {
        throw new BadRequestException(
          'Prompt rejected by Zara AI Security Guard: suspected prompt-injection or unauthorized override instruction.',
        );
      }
    }
    return prompt.trim();
  }

  // Lightweight deterministic 48-dim trigram vector for pgvector-compatible local RAG
  private computeEmbedding(text: string): number[] {
    const vec = new Array<number>(48).fill(0);
    const clean = text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
    for (let i = 0; i < clean.length - 2; i++) {
      const code = (clean.charCodeAt(i) * 31 + clean.charCodeAt(i + 1) * 17 + clean.charCodeAt(i + 2)) % 48;
      vec[code] += 1;
    }
    const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
    return vec.map((v) => Number((v / norm).toFixed(4)));
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0;
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) dot += a[i] * b[i];
    return dot;
  }

  async indexTenantKnowledge(tenant: TenantContext) {
    const orgId = tenant.organizationId;
    const [customers, leads, tickets] = await Promise.all([
      this.prisma.customer.findMany({ where: { organizationId: orgId, deletedAt: null }, take: 50 }),
      this.prisma.lead.findMany({ where: { organizationId: orgId, deletedAt: null }, take: 50 }),
      this.prisma.supportTicket.findMany({ where: { organizationId: orgId, deletedAt: null }, take: 50 }),
    ]);

    await this.prisma.aiEmbedding.deleteMany({ where: { organizationId: orgId } });
    const rows = [
      ...customers.map((c) => ({
        organizationId: orgId,
        entityType: 'CUSTOMER',
        entityId: c.id,
        contentText: `Customer ${c.name} (${c.industry || 'General'}) Health=${c.healthStatus} Score=${c.healthScore} LTV=${Number(c.lifetimeValue)}`,
      })),
      ...leads.map((l) => ({
        organizationId: orgId,
        entityType: 'LEAD',
        entityId: l.id,
        contentText: `Lead ${l.firstName} ${l.lastName} from ${l.companyName || 'Unknown'} Status=${l.statusCode} Value=${Number(l.estimatedValue)}`,
      })),
      ...tickets.map((t) => ({
        organizationId: orgId,
        entityType: 'TICKET',
        entityId: t.id,
        contentText: `Ticket ${t.ticketNumber} ${t.subject} Status=${t.status} Priority=${t.priorityLevel}`,
      })),
    ];

    if (rows.length > 0) {
      await this.prisma.aiEmbedding.createMany({
        data: rows.map((r) => ({ ...r, vectorJson: this.computeEmbedding(r.contentText) })),
      });
    }
    return { indexedCount: rows.length };
  }

  async chat(tenant: TenantContext, promptRaw: string, confirmedAction = false) {
    const prompt = this.sanitizePrompt(promptRaw);
    const lower = prompt.toLowerCase();
    const perms = new Set(tenant.permissions);
    const orgId = tenant.organizationId;

    // Sensitive destructive/payment gate
    if (/(approve payment|delete record|erase customer|refund invoice)/i.test(lower) && !confirmedAction) {
      return {
        requiresConfirmation: true,
        facts: [],
        predictions: [],
        citations: [],
        answer:
          'Confirmation required: Zara AI never approves payments or deletes CRM records automatically. Please confirm explicitly in your workspace to proceed.',
        providerUsed: 'deterministic',
      };
    }

    const facts: string[] = [];
    const predictions: string[] = [];
    const citations: Array<{ entityType: string; entityId: string; label: string }> = [];

    // 1. Stale leads query
    if (lower.includes('lead') && (lower.includes('seven') || lower.includes('7') || lower.includes('follow'))) {
      if (!perms.has(PERMISSIONS.LEADS_VIEW)) {
        return this.denyPermission('leads:view');
      }
      const cutoff = new Date(Date.now() - 7 * 86400_000);
      const staleLeads = await this.prisma.lead.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          statusCode: { notIn: ['CONVERTED', 'LOST'] },
          OR: [{ lastContactedAt: null, createdAt: { lte: cutoff } }, { lastContactedAt: { lte: cutoff } }],
        },
        take: 10,
      });
      facts.push(`Found ${staleLeads.length} active lead(s) without follow-up in 7+ days.`);
      for (const l of staleLeads) {
        citations.push({ entityType: 'Lead', entityId: l.id, label: `${l.firstName} ${l.lastName} (${l.companyName || 'No company'})` });
      }
    }

    // 2. At-risk customers / churn query
    if (lower.includes('risk') || lower.includes('churn') || lower.includes('leaving')) {
      if (!perms.has(PERMISSIONS.CUSTOMERS_VIEW)) {
        return this.denyPermission('customers:view');
      }
      const atRisk = await this.prisma.customer.findMany({
        where: { organizationId: orgId, deletedAt: null, healthStatus: { in: ['AT_RISK', 'NEEDS_ATTENTION'] } },
        orderBy: { healthScore: 'asc' },
        take: 10,
      });
      facts.push(`${atRisk.length} customer(s) currently flag Needs Attention or At Risk based on overdue invoices, support escalations, and missed commitments.`);
      for (const c of atRisk) {
        citations.push({ entityType: 'Customer', entityId: c.id, label: `${c.name} (Health ${c.healthScore}/100)` });
      }
      predictions.push('Prediction: Customers below Health 50 with open escalated tickets have an elevated renewal churn probability unless intervened within 7 days.');
    }

    // 3. Revenue / department query (strictly requires finance:view)
    if (lower.includes('revenue') || lower.includes('invoice') || lower.includes('department')) {
      if (!perms.has(PERMISSIONS.FINANCE_VIEW)) {
        return this.denyPermission('finance:view');
      }
      const paidAgg = await this.prisma.invoice.aggregate({
        where: { organizationId: orgId, status: { in: ['PAID', 'PARTIAL'] } },
        _sum: { paidAmount: true },
        _count: true,
      });
      const overdueAgg = await this.prisma.invoice.aggregate({
        where: { organizationId: orgId, status: 'OVERDUE' },
        _sum: { balanceDue: true },
        _count: true,
      });
      facts.push(
        `Collected revenue across ${paidAgg._count} invoice(s): ${tenant.currencyCode} ${Number(paidAgg._sum.paidAmount || 0).toLocaleString()}. Outstanding overdue balance across ${overdueAgg._count} invoice(s): ${tenant.currencyCode} ${Number(overdueAgg._sum.balanceDue || 0).toLocaleString()}.`,
      );
    }

    // 4. Pending deals / conversion query
    if (lower.includes('deal') || lower.includes('prioritize') || lower.includes('conversion') || lower.includes('sales')) {
      if (!perms.has(PERMISSIONS.SALES_VIEW)) {
        return this.denyPermission('sales:view');
      }
      const openOpps = await this.prisma.opportunity.findMany({
        where: { organizationId: orgId, deletedAt: null, status: 'OPEN' },
        include: { customer: { select: { name: true } }, stage: { select: { name: true } } },
        orderBy: [{ probability: 'desc' }, { value: 'desc' }],
        take: 5,
      });
      facts.push(`Top ${openOpps.length} open pipeline deals ranked by probability and deal value.`);
      for (const o of openOpps) {
        citations.push({
          entityType: 'Opportunity',
          entityId: o.id,
          label: `${o.title} (${o.customer.name} · ${tenant.currencyCode} ${Number(o.value).toLocaleString()} · ${o.probability}%)`,
        });
      }
      predictions.push('Recommendation: Prioritize high-probability deals in late stages while reviewing deals stagnant >14 days.');
    }

    // Fallback: RAG semantic search over tenant embeddings + general snapshot
    if (facts.length === 0) {
      let embeddings = await this.prisma.aiEmbedding.findMany({ where: { organizationId: orgId }, take: 150 });
      if (embeddings.length === 0) {
        await this.indexTenantKnowledge(tenant);
        embeddings = await this.prisma.aiEmbedding.findMany({ where: { organizationId: orgId }, take: 150 });
      }
      const qVec = this.computeEmbedding(prompt);
      const ranked = embeddings
        .map((e) => ({
          item: e,
          sim: this.cosineSimilarity(qVec, (e.vectorJson as number[]) || []),
        }))
        .sort((a, b) => b.sim - a.sim)
        .slice(0, 4);

      for (const r of ranked) {
        if ((r.item.entityType === 'LEAD' && !perms.has(PERMISSIONS.LEADS_VIEW)) ||
            (r.item.entityType === 'CUSTOMER' && !perms.has(PERMISSIONS.CUSTOMERS_VIEW)) ||
            (r.item.entityType === 'TICKET' && !perms.has(PERMISSIONS.SUPPORT_VIEW))) {
          continue;
        }
        facts.push(r.item.contentText);
        citations.push({ entityType: r.item.entityType, entityId: r.item.entityId, label: r.item.contentText });
      }
    }

    // Optional external LLM enrichment if configured by tenant or env
    const activeProviderCfg = await this.prisma.aiProviderConfig.findFirst({
      where: { organizationId: orgId, isEnabled: true, isDefault: true },
    });
    let providerUsed = activeProviderCfg?.provider || process.env.AI_DEFAULT_PROVIDER || 'DETERMINISTIC';
    let llmSynthesis = '';

    if (providerUsed === 'OPENAI' && (activeProviderCfg?.apiKeyEnc || process.env.OPENAI_API_KEY)) {
      try {
        const apiKey = activeProviderCfg?.apiKeyEnc
          ? decryptSecret(activeProviderCfg.apiKeyEnc)
          : process.env.OPENAI_API_KEY!;
        const resp = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: activeProviderCfg?.model || 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content:
                  'You are Zara AI CRM Analyst. Only cite verified facts provided below. Clearly separate Facts from Predictions.',
              },
              { role: 'user', content: `Facts:\n${facts.join('\n')}\n\nQuestion: ${prompt}` },
            ],
            max_tokens: 350,
          }),
        });
        if (resp.ok) {
          const json = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
          llmSynthesis = json.choices?.[0]?.message?.content || '';
        } else {
          providerUsed = 'DETERMINISTIC';
        }
      } catch {
        providerUsed = 'DETERMINISTIC';
      }
    }

    const answer =
      llmSynthesis ||
      [
        facts.length > 0 ? `Verified CRM Facts:\n- ${facts.join('\n- ')}` : 'No matching permitted records found for that query.',
        predictions.length > 0 ? `\nAI Analysis & Predictions:\n- ${predictions.join('\n- ')}` : '',
      ]
        .filter(Boolean)
        .join('\n');

    const promptTokens = Math.ceil(prompt.length / 4) + 80;
    const completionTokens = Math.ceil(answer.length / 4);

    await this.prisma.aiUsageLog.create({
      data: {
        organizationId: orgId,
        userId: tenant.userId,
        provider: providerUsed,
        model: activeProviderCfg?.model || 'zara-crm-analyst-v1',
        feature: 'CHAT',
        promptTokens,
        completionTokens,
        estimatedCost: providerUsed === 'DETERMINISTIC' ? 0 : (promptTokens + completionTokens) * 0.000002,
      },
    });
    await this.audit.incrementUsage(orgId, 'AI_TOKENS', promptTokens + completionTokens);

    return {
      requiresConfirmation: false,
      answer,
      facts,
      predictions,
      citations,
      providerUsed,
    };
  }

  private denyPermission(missingPerm: string) {
    return {
      requiresConfirmation: false,
      answer: `Access restricted: Your role does not include "${missingPerm}" required to retrieve those CRM records.`,
      facts: [],
      predictions: [],
      citations: [],
      providerUsed: 'RBAC_GUARD',
    };
  }

  async customerSummary(tenant: TenantContext, customerId: string) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: customerId, organizationId: tenant.organizationId, deletedAt: null },
      include: {
        interactions: { orderBy: { createdAt: 'desc' }, take: 10 },
        opportunities: true,
        supportTickets: true,
        commitments: true,
        invoices: true,
      },
    });
    if (!cust) throw new BadRequestException('Customer not found');

    const perms = new Set(tenant.permissions);
    const totalBilled = perms.has(PERMISSIONS.FINANCE_VIEW)
      ? cust.invoices.reduce((s, i) => s + Number(i.totalAmount), 0)
      : null;

    await this.prisma.aiUsageLog.create({
      data: {
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        provider: 'DETERMINISTIC',
        model: 'zara-crm-analyst-v1',
        feature: 'CUSTOMER_SUMMARY',
        promptTokens: 120,
        completionTokens: 140,
      },
    });

    return {
      customerId: cust.id,
      customerName: cust.name,
      facts: [
        `Relationship Health: ${cust.healthStatus} (${cust.healthScore}/100) | Effort Score: ${cust.effortScore}/100.`,
        `Recent Interactions: ${cust.interactions.length} logged touchpoint(s).`,
        `Pipeline Deals: ${cust.opportunities.length} total (${cust.opportunities.filter((o) => o.status === 'OPEN').length} open).`,
        `Support History: ${cust.supportTickets.length} ticket(s), ${cust.supportTickets.filter((t) => t.status === 'ESCALATED').length} escalated.`,
        `Commitments: ${cust.commitments.filter((c) => c.status === 'ACTIVE').length} active, ${cust.commitments.filter((c) => c.status === 'OVERDUE').length} overdue.`,
        totalBilled !== null ? `Billed Revenue: ${tenant.currencyCode} ${totalBilled.toLocaleString()}.` : 'Financial totals hidden by role permissions.',
      ],
      prediction:
        cust.healthScore < 60
          ? 'Elevated risk detected. Recommend immediate executive check-in and resolution of overdue commitments/tickets.'
          : 'Stable relationship trajectory. Good candidate for quarterly expansion review.',
    };
  }

  async draftEmailOrProposal(tenant: TenantContext, dto: { purpose: string; recipientName?: string; context?: string }) {
    const recipient = dto.recipientName || 'Valued Partner';
    const draft = `Subject: Follow-up regarding ${dto.purpose}\n\nHi ${recipient},\n\nThank you for collaborating with our team. Based on our latest review (${dto.context || 'upcoming priorities'}), here are our proposed next steps and delivery timeline.\n\nPlease let us know your preferred time this week to confirm details.\n\nBest regards,\nZARA CRM Team`;
    await this.prisma.aiUsageLog.create({
      data: {
        organizationId: tenant.organizationId,
        userId: tenant.userId,
        provider: 'DETERMINISTIC',
        model: 'zara-crm-analyst-v1',
        feature: 'DRAFT_ASSIST',
        promptTokens: 60,
        completionTokens: 90,
      },
    });
    return { draft };
  }

  async getUsageAndConfig(tenant: TenantContext) {
    const [logs, configs] = await Promise.all([
      this.prisma.aiUsageLog.findMany({
        where: { organizationId: tenant.organizationId },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      this.prisma.aiProviderConfig.findMany({
        where: { organizationId: tenant.organizationId },
        select: { id: true, provider: true, model: true, isDefault: true, isEnabled: true, updatedAt: true },
      }),
    ]);
    return { logs, configs };
  }

  async configureProvider(
    tenant: TenantContext,
    dto: { provider: string; model: string; apiKey?: string; isDefault?: boolean },
  ) {
    if (dto.isDefault) {
      await this.prisma.aiProviderConfig.updateMany({
        where: { organizationId: tenant.organizationId },
        data: { isDefault: false },
      });
    }
    return this.prisma.aiProviderConfig.upsert({
      where: { organizationId_provider: { organizationId: tenant.organizationId, provider: dto.provider.toUpperCase() } },
      update: {
        model: dto.model,
        isDefault: Boolean(dto.isDefault),
        isEnabled: true,
        ...(dto.apiKey ? { apiKeyEnc: encryptSecret(dto.apiKey) } : {}),
      },
      create: {
        organizationId: tenant.organizationId,
        provider: dto.provider.toUpperCase(),
        model: dto.model,
        isDefault: Boolean(dto.isDefault),
        isEnabled: true,
        apiKeyEnc: dto.apiKey ? encryptSecret(dto.apiKey) : null,
      },
      select: { id: true, provider: true, model: true, isDefault: true, isEnabled: true },
    });
  }
}

