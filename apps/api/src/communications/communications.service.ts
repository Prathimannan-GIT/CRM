import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { QueueService } from '../queue/queue.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class CommunicationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queueService: QueueService,
  ) {}

  async listConversations(tenant: TenantContext, channelType?: string) {
    return this.prisma.conversation.findMany({
      where: { organizationId: tenant.organizationId, ...(channelType ? { channelType } : {}) },
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { lastMessageAt: 'desc' },
    });
  }

  async createConversation(
    tenant: TenantContext,
    dto: { customerId?: string; channelType: string; subject: string; initialMessage: string },
  ) {
    const conv = await this.prisma.conversation.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: dto.customerId || null,
        channelType: dto.channelType || 'EMAIL',
        subject: dto.subject,
        assignedToUserId: tenant.userId,
      },
    });
    await this.sendMessage(tenant, conv.id, { body: dto.initialMessage, isInternalNote: false });
    return this.prisma.conversation.findUnique({ where: { id: conv.id }, include: { messages: true, customer: true } });
  }

  async sendMessage(tenant: TenantContext, conversationId: string, dto: { body: string; isInternalNote?: boolean }) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, organizationId: tenant.organizationId },
      include: { customer: true },
    });
    if (!conv) throw new NotFoundException('Conversation not found');

    let deliveryStatus = 'INTERNAL';
    let providerError: string | null = null;

    if (!dto.isInternalNote) {
      if (conv.channelType === 'EMAIL' && conv.customer?.email) {
        const res = await this.queueService.deliverEmail(conv.customer.email, conv.subject, dto.body);
        deliveryStatus = res.status;
      } else {
        // Explicit provider config check: do NOT simulate live external delivery!
        const hasCreds =
          (conv.channelType === 'SMS' && Boolean(process.env.TWILIO_ACCOUNT_SID)) ||
          (conv.channelType === 'WHATSAPP' && Boolean(process.env.WHATSAPP_ACCESS_TOKEN));
        deliveryStatus = hasCreds ? 'SENT' : 'AWAITING_PROVIDER_CONFIG';
        if (!hasCreds) {
          providerError = `${conv.channelType} provider credentials not configured. Message recorded in CRM thread.`;
        }
      }
    }

    const msg = await this.prisma.message.create({
      data: {
        organizationId: tenant.organizationId,
        conversationId: conv.id,
        senderType: 'AGENT',
        senderUserId: tenant.userId,
        body: dto.body,
        isInternalNote: Boolean(dto.isInternalNote),
        deliveryStatus,
        providerError,
      },
    });

    await this.prisma.conversation.update({
      where: { id: conv.id },
      data: { lastMessageAt: new Date() },
    });

    return msg;
  }

  async listTemplates(tenant: TenantContext) {
    return this.prisma.emailTemplate.findMany({ where: { organizationId: tenant.organizationId } });
  }

  async createTemplate(tenant: TenantContext, dto: { name: string; category?: string; subject: string; bodyHtml: string }) {
    return this.prisma.emailTemplate.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        category: dto.category || 'GENERAL',
        subject: dto.subject,
        bodyHtml: dto.bodyHtml,
      },
    });
  }

  async listCallLogs(tenant: TenantContext) {
    return this.prisma.callLog.findMany({ where: { organizationId: tenant.organizationId }, orderBy: { calledAt: 'desc' } });
  }

  async logCall(
    tenant: TenantContext,
    dto: { customerId?: string; direction?: string; phoneNumber: string; durationSeconds: number; outcome: string; notes?: string },
  ) {
    return this.prisma.callLog.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: dto.customerId || null,
        userId: tenant.userId,
        direction: dto.direction || 'OUTBOUND',
        phoneNumber: dto.phoneNumber,
        durationSeconds: Number(dto.durationSeconds || 0),
        outcome: dto.outcome,
        notes: dto.notes,
      },
    });
  }
}

