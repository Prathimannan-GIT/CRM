import { Injectable, NotFoundException } from '@nestjs/common';
import { PERMISSIONS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/services/audit.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class ContinuityAndTrustService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // Signature Feature 03: Customer Memory Graph (RBAC-filtered)
  async getCustomerMemoryGraph(tenant: TenantContext, customerId: string) {
    const perms = new Set(tenant.permissions);
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, organizationId: tenant.organizationId, deletedAt: null },
      include: {
        contacts: true,
        opportunities: true,
        supportTickets: true,
        invoices: perms.has(PERMISSIONS.FINANCE_VIEW),
        commitments: true,
        documents: { where: { deletedAt: null } },
        interactions: { take: 10, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    const nodes: Array<{ id: string; type: string; label: string; status?: string }> = [
      { id: `customer:${customer.id}`, type: 'CUSTOMER', label: customer.name, status: customer.healthStatus },
    ];
    const edges: Array<{ source: string; target: string; relationship: string }> = [];

    for (const c of customer.contacts) {
      nodes.push({ id: `contact:${c.id}`, type: 'CONTACT', label: `${c.firstName} ${c.lastName}`.trim() });
      edges.push({ source: `customer:${customer.id}`, target: `contact:${c.id}`, relationship: c.designation || 'Contact' });
    }
    for (const o of customer.opportunities) {
      nodes.push({ id: `deal:${o.id}`, type: 'DEAL', label: o.title, status: o.status });
      edges.push({ source: `customer:${customer.id}`, target: `deal:${o.id}`, relationship: 'Opportunity' });
    }
    for (const t of customer.supportTickets) {
      nodes.push({ id: `ticket:${t.id}`, type: 'TICKET', label: `${t.ticketNumber}: ${t.subject}`, status: t.status });
      edges.push({ source: `customer:${customer.id}`, target: `ticket:${t.id}`, relationship: 'Support Case' });
    }
    for (const inv of customer.invoices) {
      nodes.push({ id: `invoice:${inv.id}`, type: 'INVOICE', label: `${inv.invoiceNumber} (${Number(inv.totalAmount)})`, status: inv.status });
      edges.push({ source: `customer:${customer.id}`, target: `invoice:${inv.id}`, relationship: 'Billing' });
    }
    for (const com of customer.commitments) {
      nodes.push({ id: `commitment:${com.id}`, type: 'COMMITMENT', label: com.title, status: com.status });
      edges.push({ source: `customer:${customer.id}`, target: `commitment:${com.id}`, relationship: 'Promise' });
    }
    for (const doc of customer.documents) {
      nodes.push({ id: `doc:${doc.id}`, type: 'DOCUMENT', label: doc.title });
      edges.push({ source: `customer:${customer.id}`, target: `doc:${doc.id}`, relationship: 'Document' });
    }

    return { customer, nodes, edges };
  }

  // Signature Feature 07: Knowledge Continuity
  async listHandovers(tenant: TenantContext) {
    return this.prisma.knowledgeHandoverRecord.findMany({
      where: { organizationId: tenant.organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async generateHandover(
    tenant: TenantContext,
    dto: { handoverType: 'CUSTOMER' | 'EMPLOYEE_DEPARTURE' | 'PROJECT'; subjectTitle: string; fromUserId?: string; toUserId?: string; customerId?: string },
  ) {
    const orgId = tenant.organizationId;
    const [openTickets, activeCommitments, openDeals, recentDecisions] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          status: { notIn: ['RESOLVED', 'CLOSED'] },
          ...(dto.customerId ? { customerId: dto.customerId } : {}),
          ...(dto.fromUserId ? { assignedToUserId: dto.fromUserId } : {}),
        },
        select: { id: true, ticketNumber: true, subject: true, priorityLevel: true },
      }),
      this.prisma.customerCommitment.findMany({
        where: {
          organizationId: orgId,
          status: { in: ['ACTIVE', 'OVERDUE', 'ESCALATED'] },
          ...(dto.customerId ? { customerId: dto.customerId } : {}),
          ...(dto.fromUserId ? { responsibleUserId: dto.fromUserId } : {}),
        },
        select: { id: true, title: true, dueDate: true, status: true },
      }),
      this.prisma.opportunity.findMany({
        where: {
          organizationId: orgId,
          deletedAt: null,
          status: 'OPEN',
          ...(dto.customerId ? { customerId: dto.customerId } : {}),
          ...(dto.fromUserId ? { assignedToUserId: dto.fromUserId } : {}),
        },
        select: { id: true, title: true, value: true },
      }),
      this.prisma.decisionJournalEntry.findMany({
        where: { organizationId: orgId },
        take: 5,
        orderBy: { decisionDate: 'desc' },
        select: { id: true, title: true, expectedOutcome: true },
      }),
    ]);

    const summaryMarkdown = [
      `## Handover Package: ${dto.subjectTitle}`,
      `- **Type:** ${dto.handoverType}`,
      `- **Open Deals:** ${openDeals.length}`,
      `- **Unresolved Tickets:** ${openTickets.length}`,
      `- **Active/Overdue Commitments:** ${activeCommitments.length}`,
      `- **Recent Strategic Decisions:** ${recentDecisions.length}`,
    ].join('\n');

    return this.prisma.knowledgeHandoverRecord.create({
      data: {
        organizationId: orgId,
        handoverType: dto.handoverType,
        subjectTitle: dto.subjectTitle,
        fromUserId: dto.fromUserId || null,
        toUserId: dto.toUserId || null,
        customerId: dto.customerId || null,
        summaryMarkdown,
        openIssuesJson: { openTickets, activeCommitments, openDeals } as object,
        decisionsJson: recentDecisions as object,
      },
    });
  }

  // Signature Feature 09: Customer Trust Passport
  async listConsents(tenant: TenantContext, customerId?: string) {
    return this.prisma.customerConsent.findMany({
      where: { organizationId: tenant.organizationId, ...(customerId ? { customerId } : {}) },
      include: { customer: { select: { id: true, name: true, email: true } } },
      orderBy: { recordedAt: 'desc' },
    });
  }

  async recordConsent(
    tenant: TenantContext,
    dto: { customerId: string; purpose: string; granted: boolean; source: string; jurisdiction?: string },
  ) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!cust) throw new NotFoundException('Customer not found');

    return this.prisma.customerConsent.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        purpose: dto.purpose,
        granted: dto.granted,
        source: dto.source,
        jurisdiction: dto.jurisdiction || 'GLOBAL',
        revokedAt: dto.granted ? null : new Date(),
      },
      include: { customer: { select: { id: true, name: true } } },
    });
  }

  async listDataSubjectRequests(tenant: TenantContext) {
    return this.prisma.dataSubjectRequest.findMany({
      where: { organizationId: tenant.organizationId },
      include: { customer: { select: { id: true, name: true, email: true } } },
      orderBy: { requestedAt: 'desc' },
    });
  }

  async createDataSubjectRequest(
    tenant: TenantContext,
    dto: { customerId: string; requestType: 'ACCESS' | 'CORRECTION' | 'EXPORT' | 'DELETION'; details?: string },
  ) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!cust) throw new NotFoundException('Customer not found');

    return this.prisma.dataSubjectRequest.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: cust.id,
        requestType: dto.requestType,
        details: dto.details,
        status: 'PENDING',
      },
      include: { customer: { select: { id: true, name: true } } },
    });
  }

  async processDataSubjectRequest(tenant: TenantContext, id: string) {
    const req = await this.prisma.dataSubjectRequest.findFirst({
      where: { id, organizationId: tenant.organizationId },
    });
    if (!req) throw new NotFoundException('Privacy request not found');

    const custData = await this.prisma.customer.findUnique({
      where: { id: req.customerId },
      include: { contacts: true, addresses: true, consents: true, interactions: true },
    });

    let exportPayload: object | undefined = undefined;
    let resolutionNote = 'Processed in accordance with tenant privacy retention controls.';

    if (req.requestType === 'EXPORT' || req.requestType === 'ACCESS') {
      exportPayload = (custData ?? {}) as object;
      resolutionNote = 'Generated verified customer privacy data export package.';
    } else if (req.requestType === 'DELETION') {
      // Anonymize PII while preserving immutable accounting/audit references
      await this.prisma.customer.update({
        where: { id: req.customerId },
        data: {
          name: `Redacted Customer (${req.customerId.slice(0, 6)})`,
          email: null,
          phone: null,
          taxNumber: null,
          deletedAt: new Date(),
        },
      });
      await this.prisma.contact.updateMany({
        where: { customerId: req.customerId },
        data: { firstName: 'Redacted', lastName: 'User', email: null, phone: null },
      });
      resolutionNote = 'Customer PII anonymized while preserving statutory financial ledger hashes.';
    }

    const updated = await this.prisma.dataSubjectRequest.update({
      where: { id: req.id },
      data: {
        status: 'COMPLETED',
        resolutionNote,
        exportPayload: exportPayload ?? undefined,
        completedAt: new Date(),
      },
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: `PRIVACY_DSR_${req.requestType}_COMPLETED`,
      entityType: 'DataSubjectRequest',
      entityId: req.id,
    });

    return updated;
  }

  // Signature Feature 13: Decision Journal
  async listDecisions(tenant: TenantContext, search?: string) {
    return this.prisma.decisionJournalEntry.findMany({
      where: {
        organizationId: tenant.organizationId,
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { problem: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        decisionMaker: { select: { id: true, fullName: true } },
        reviews: { orderBy: { reviewedAt: 'desc' } },
      },
      orderBy: { decisionDate: 'desc' },
    });
  }

  async createDecision(
    tenant: TenantContext,
    dto: { title: string; businessContext: string; problem: string; alternatives?: string[]; expectedOutcome: string; followUpDate?: string | null; tags?: string[] },
  ) {
    return this.prisma.decisionJournalEntry.create({
      data: {
        organizationId: tenant.organizationId,
        decisionMakerId: tenant.userId,
        title: dto.title,
        businessContext: dto.businessContext,
        problem: dto.problem,
        alternatives: dto.alternatives || [],
        expectedOutcome: dto.expectedOutcome,
        followUpDate: dto.followUpDate ? new Date(dto.followUpDate) : null,
        tags: dto.tags || [],
      },
      include: { decisionMaker: { select: { id: true, fullName: true } }, reviews: true },
    });
  }

  async addDecisionReview(
    tenant: TenantContext,
    decisionId: string,
    dto: { actualOutcome: string; lessonsLearned: string; outcomeRating: number },
  ) {
    const decision = await this.prisma.decisionJournalEntry.findFirst({
      where: { id: decisionId, organizationId: tenant.organizationId },
    });
    if (!decision) throw new NotFoundException('Decision journal entry not found');

    await this.prisma.decisionJournalEntry.update({ where: { id: decisionId }, data: { status: 'REVIEWED' } });
    return this.prisma.decisionOutcomeReview.create({
      data: {
        decisionId,
        reviewerId: tenant.userId,
        actualOutcome: dto.actualOutcome,
        lessonsLearned: dto.lessonsLearned,
        outcomeRating: Math.min(5, Math.max(1, Number(dto.outcomeRating || 3))),
      },
    });
  }
}

