import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class PortalsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getLinkedCustomer(tenant: TenantContext) {
    const customer = await this.prisma.customer.findFirst({
      where: { organizationId: tenant.organizationId, portalUserId: tenant.userId, deletedAt: null },
      include: { preferences: true },
    });
    if (!customer) {
      throw new ForbiddenException('No customer profile linked to this external portal account');
    }
    return customer;
  }

  async getCustomerPortalSummary(tenant: TenantContext) {
    const customer = await this.getLinkedCustomer(tenant);
    const [quotations, invoices, payments, tickets, documents, commitments, consents] = await Promise.all([
      this.prisma.quotation.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id }, include: { items: true } }),
      this.prisma.invoice.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id }, include: { items: true } }),
      this.prisma.payment.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id } }),
      this.prisma.supportTicket.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id, deletedAt: null }, include: { comments: { where: { isInternal: false } } } }),
      this.prisma.document.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id, isSharedPortal: true, deletedAt: null }, include: { versions: true } }),
      this.prisma.customerCommitment.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id } }),
      this.prisma.customerConsent.findMany({ where: { organizationId: tenant.organizationId, customerId: customer.id } }),
    ]);
    return { customer, quotations, invoices, payments, tickets, documents, commitments, consents };
  }

  async approvePortalQuotation(tenant: TenantContext, quotationId: string, approve: boolean) {
    const customer = await this.getLinkedCustomer(tenant);
    const quote = await this.prisma.quotation.findFirst({
      where: { id: quotationId, organizationId: tenant.organizationId, customerId: customer.id },
    });
    if (!quote) throw new NotFoundException('Quotation not found for your account');
    return this.prisma.quotation.update({
      where: { id: quote.id },
      data: { status: approve ? 'APPROVED' : 'REJECTED', approvedAt: new Date() },
    });
  }

  async createPortalTicket(tenant: TenantContext, dto: { subject: string; description: string }) {
    const customer = await this.getLinkedCustomer(tenant);
    const ticketNumber = `TKT-${Math.floor(10000 + Math.random() * 90000)}`;
    return this.prisma.supportTicket.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: customer.id,
        ticketNumber,
        subject: dto.subject,
        description: dto.description,
        priorityLevel: 'MEDIUM',
        status: 'OPEN',
        createdByUserId: tenant.userId,
      },
    });
  }

  async submitFeedback(tenant: TenantContext, dto: { ticketId?: string; rating: number; comment?: string }) {
    const customer = await this.getLinkedCustomer(tenant);
    return this.prisma.customerFeedback.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: customer.id,
        ticketId: dto.ticketId || null,
        rating: Math.min(5, Math.max(1, Number(dto.rating))),
        comment: dto.comment,
      },
    });
  }

  async getPartnerPortalSummary(tenant: TenantContext) {
    const [orders, suppliers] = await Promise.all([
      this.prisma.salesOrder.findMany({
        where: { organizationId: tenant.organizationId, partnerUserId: tenant.userId },
        include: { customer: { select: { name: true } }, items: { include: { inventoryProduct: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.supplier.findMany({
        where: { organizationId: tenant.organizationId, partnerUserId: tenant.userId },
        include: { purchaseOrders: { include: { items: true } } },
      }),
    ]);
    return { orders, suppliers };
  }

  async updatePartnerOrderStatus(tenant: TenantContext, orderId: string, status: string) {
    const order = await this.prisma.salesOrder.findFirst({
      where: { id: orderId, organizationId: tenant.organizationId, partnerUserId: tenant.userId },
    });
    if (!order) throw new ForbiddenException('Order not assigned to your partner account');
    return this.prisma.salesOrder.update({ where: { id: order.id }, data: { status } });
  }
}

