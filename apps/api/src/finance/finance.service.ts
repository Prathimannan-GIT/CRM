import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SOCKET_EVENTS } from '@zara/shared-types';
import { PrismaService } from '../database/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { AuditService } from '../common/services/audit.service';
import { QueueService } from '../queue/queue.service';
import { sha256 } from '../common/security/crypto.util';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly audit: AuditService,
    private readonly queueService: QueueService,
  ) {}

  async listInvoices(tenant: TenantContext, status?: string) {
    return this.prisma.invoice.findMany({
      where: { organizationId: tenant.organizationId, ...(status ? { status } : {}) },
      include: {
        customer: { select: { id: true, name: true, email: true } },
        items: true,
        paymentAllocations: { include: { payment: true } },
        creditNotes: true,
      },
      orderBy: { issueDate: 'desc' },
    });
  }

  async getInvoiceById(tenant: TenantContext, id: string) {
    const inv = await this.prisma.invoice.findFirst({
      where: { id, organizationId: tenant.organizationId },
      include: {
        customer: true,
        items: true,
        paymentAllocations: { include: { payment: true } },
        creditNotes: true,
      },
    });
    if (!inv) throw new NotFoundException('Invoice not found');
    return inv;
  }

  async createInvoice(
    tenant: TenantContext,
    dto: {
      customerId: string;
      quotationId?: string | null;
      currencyCode?: string;
      dueDate: string;
      taxType?: 'STANDARD' | 'GST_INTRA' | 'GST_INTER' | 'NONE';
      taxRatePercent?: number;
      discountAmount?: number;
      notes?: string;
      items: Array<{ name: string; description?: string; quantity: number; unitPrice: number }>;
    },
  ) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: dto.customerId, organizationId: tenant.organizationId, deletedAt: null },
    });
    if (!customer) throw new NotFoundException('Customer not found');

    const subtotal = Number(
      dto.items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.unitPrice), 0).toFixed(2),
    );
    const discountAmount = Math.min(subtotal, Number(dto.discountAmount || 0));
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxType = dto.taxType || 'STANDARD';
    const rate = taxType === 'NONE' ? 0 : Number(dto.taxRatePercent || 0);
    const taxAmount = Number(((taxable * rate) / 100).toFixed(2));

    let taxBreakdown: Record<string, number> = { tax: taxAmount };
    if (taxType === 'GST_INTRA') {
      const half = Number((taxAmount / 2).toFixed(2));
      taxBreakdown = { cgst: half, sgst: Number((taxAmount - half).toFixed(2)), igst: 0 };
    } else if (taxType === 'GST_INTER') {
      taxBreakdown = { cgst: 0, sgst: 0, igst: taxAmount };
    }

    const totalAmount = Number((taxable + taxAmount).toFixed(2));
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const invoice = await this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      return tx.invoice.create({
        data: {
          organizationId: tenant.organizationId,
          invoiceNumber,
          customerId: customer.id,
          quotationId: dto.quotationId || null,
          currencyCode: dto.currencyCode || tenant.currencyCode,
          status: 'SENT',
          dueDate: new Date(dto.dueDate),
          subtotal,
          discountAmount,
          taxType,
          taxRatePercent: rate,
          taxAmount,
          taxBreakdown,
          totalAmount,
          paidAmount: 0,
          balanceDue: totalAmount,
          notes: dto.notes,
          createdByUserId: tenant.userId,
          items: {
            create: dto.items.map((it) => ({
              name: it.name,
              description: it.description,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              lineTotal: Number((it.quantity * it.unitPrice).toFixed(2)),
            })),
          },
        },
        include: { items: true, customer: true },
      });
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'INVOICE_CREATED',
      entityType: 'Invoice',
      entityId: invoice.id,
      details: { invoiceNumber, totalAmount },
    });

    return invoice;
  }

  async recordPayment(
    tenant: TenantContext,
    invoiceId: string,
    dto: { amount: number; method: string; reference?: string; notes?: string },
  ) {
    const result = await this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id: invoiceId, organizationId: tenant.organizationId },
      });
      if (!invoice) throw new NotFoundException('Invoice not found');
      if (invoice.status === 'VOID') throw new BadRequestException('Cannot pay a voided invoice');

      const balanceDue = Number(invoice.balanceDue);
      const payAmount = Number(dto.amount);
      if (payAmount <= 0) throw new BadRequestException('Payment amount must be positive');
      if (payAmount > balanceDue + 0.01) {
        throw new BadRequestException(`Payment (${payAmount}) exceeds remaining invoice balance (${balanceDue})`);
      }

      const paymentNumber = `PAY-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
      const immutableHash = sha256(
        `${tenant.organizationId}:${invoice.id}:${payAmount}:${dto.method}:${Date.now()}`,
      );

      const payment = await tx.payment.create({
        data: {
          organizationId: tenant.organizationId,
          customerId: invoice.customerId,
          paymentNumber,
          amount: payAmount,
          currencyCode: invoice.currencyCode,
          method: dto.method,
          reference: dto.reference,
          notes: dto.notes,
          recordedById: tenant.userId,
          allocations: { create: [{ invoiceId: invoice.id, amount: payAmount }] },
          transactions: {
            create: [
              {
                organizationId: tenant.organizationId,
                entryType: 'CREDIT',
                amount: payAmount,
                gateway: dto.method.includes('STRIPE') ? 'STRIPE_SANDBOX' : dto.method.includes('RAZORPAY') ? 'RAZORPAY_SANDBOX' : 'MANUAL',
                gatewayRef: dto.reference || null,
                status: 'RECORDED',
                immutableHash,
              },
            ],
          },
        },
        include: { transactions: true },
      });

      const nextPaid = Number((Number(invoice.paidAmount) + payAmount).toFixed(2));
      const nextBalance = Math.max(0, Number((Number(invoice.totalAmount) - nextPaid).toFixed(2)));
      const nextStatus = nextBalance <= 0.01 ? 'PAID' : 'PARTIAL';

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: { paidAmount: nextPaid, balanceDue: nextBalance, status: nextStatus },
        include: { customer: true, items: true },
      });

      await tx.customer.update({
        where: { id: invoice.customerId },
        data: { lifetimeValue: { increment: payAmount } },
      });

      return { payment, invoice: updatedInvoice };
    });

    this.realtime.emitToOrganization(tenant.organizationId, SOCKET_EVENTS.INVOICE_PAID, {
      invoiceId: result.invoice.id,
      invoiceNumber: result.invoice.invoiceNumber,
      amount: dto.amount,
      status: result.invoice.status,
    });

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'PAYMENT_RECORDED',
      entityType: 'Payment',
      entityId: result.payment.id,
      details: { invoiceId, amount: dto.amount },
    });

    return result;
  }

  async issueCreditNote(tenant: TenantContext, invoiceId: string, amount: number, reason: string) {
    return this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      const inv = await tx.invoice.findFirst({ where: { id: invoiceId, organizationId: tenant.organizationId } });
      if (!inv) throw new NotFoundException('Invoice not found');
      if (amount <= 0 || amount > Number(inv.totalAmount)) {
        throw new BadRequestException('Invalid credit note amount');
      }
      const creditNumber = `CN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const credit = await tx.creditNote.create({
        data: {
          organizationId: tenant.organizationId,
          invoiceId: inv.id,
          customerId: inv.customerId,
          creditNumber,
          amount,
          reason,
        },
      });
      const nextBalance = Math.max(0, Number((Number(inv.balanceDue) - amount).toFixed(2)));
      await tx.invoice.update({
        where: { id: inv.id },
        data: { balanceDue: nextBalance, status: nextBalance <= 0.01 ? 'PAID' : inv.status },
      });
      return credit;
    });
  }

  async listPayments(tenant: TenantContext) {
    return this.prisma.payment.findMany({
      where: { organizationId: tenant.organizationId },
      include: { customer: { select: { id: true, name: true } }, allocations: { include: { invoice: { select: { invoiceNumber: true } } } }, transactions: true },
      orderBy: { paidAt: 'desc' },
    });
  }

  async listTaxConfigs(tenant: TenantContext) {
    return this.prisma.taxConfiguration.findMany({ where: { organizationId: tenant.organizationId } });
  }

  async createTaxConfig(
    tenant: TenantContext,
    dto: { name: string; taxType: string; ratePercent: number; cgstPercent?: number; sgstPercent?: number; igstPercent?: number },
  ) {
    return this.prisma.taxConfiguration.create({
      data: {
        organizationId: tenant.organizationId,
        name: dto.name,
        taxType: dto.taxType,
        ratePercent: dto.ratePercent,
        cgstPercent: dto.cgstPercent || 0,
        sgstPercent: dto.sgstPercent || 0,
        igstPercent: dto.igstPercent || 0,
      },
    });
  }

  async getFinanceReports(tenant: TenantContext) {
    const invoices = await this.prisma.invoice.findMany({
      where: { organizationId: tenant.organizationId },
      include: { customer: { select: { name: true } } },
    });
    const totalBilled = invoices.reduce((s, i) => s + Number(i.totalAmount), 0);
    const totalCollected = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
    const totalOutstanding = invoices.reduce((s, i) => s + Number(i.balanceDue), 0);
    const overdueAmount = invoices.filter((i) => i.status === 'OVERDUE').reduce((s, i) => s + Number(i.balanceDue), 0);

    return {
      currencyCode: tenant.currencyCode,
      summary: {
        totalBilled: Number(totalBilled.toFixed(2)),
        totalCollected: Number(totalCollected.toFixed(2)),
        totalOutstanding: Number(totalOutstanding.toFixed(2)),
        overdueAmount: Number(overdueAmount.toFixed(2)),
        collectionRatePercent: totalBilled > 0 ? Number(((totalCollected / totalBilled) * 100).toFixed(1)) : 100,
      },
      invoices,
    };
  }

  async sendInvoiceEmail(tenant: TenantContext, invoiceId: string, toEmail?: string) {
    const inv = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, organizationId: tenant.organizationId },
      include: { customer: true, items: true, organization: { select: { name: true } } },
    });
    if (!inv) throw new NotFoundException('Invoice not found');

    const recipient = toEmail?.trim() || inv.customer?.email;
    if (!recipient) {
      throw new BadRequestException('Customer has no email address. Enter a recipient email to send.');
    }

    const itemsRows = inv.items
      .map(
        (it) =>
          `<tr><td style="padding:6px 8px;border:1px solid #e2e8f0;">${it.name}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${Number(it.quantity)}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${inv.currencyCode} ${Number(it.unitPrice).toFixed(2)}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;">${inv.currencyCode} ${Number(it.lineTotal).toFixed(2)}</td></tr>`,
      )
      .join('');
    const html = `
      <h2>Invoice ${inv.invoiceNumber} from ${inv.organization.name}</h2>
      <p>Dear ${inv.customer.name},</p>
      <p>Please find your invoice summary below:</p>
      <table style="border-collapse:collapse;width:100%;max-width:600px;">
        <thead><tr><th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Item</th><th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Qty</th><th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Unit Price</th><th style="padding:6px 8px;border:1px solid #e2e8f0;text-align:left;">Total</th></tr></thead>
        <tbody>${itemsRows}</tbody>
      </table>
      <p><strong>Subtotal:</strong> ${inv.currencyCode} ${Number(inv.subtotal).toFixed(2)} | <strong>Tax (${inv.taxType} ${Number(inv.taxRatePercent)}%):</strong> ${inv.currencyCode} ${Number(inv.taxAmount).toFixed(2)}</p>
      <p><strong>Total:</strong> ${inv.currencyCode} ${Number(inv.totalAmount).toFixed(2)} | <strong>Balance Due:</strong> ${inv.currencyCode} ${Number(inv.balanceDue).toFixed(2)}</p>
      <p><strong>Due Date:</strong> ${inv.dueDate.toISOString().slice(0, 10)}</p>
    `;

    const delivery = await this.queueService.deliverEmail(
      recipient,
      `Invoice ${inv.invoiceNumber} (${inv.currencyCode} ${Number(inv.totalAmount).toFixed(2)})`,
      html,
      { organizationId: tenant.organizationId, throwOnError: false, recordLog: true, source: `invoice:${inv.invoiceNumber}` },
    );

    if (inv.status === 'DRAFT' && delivery.status === 'SENT') {
      await this.prisma.invoice.update({ where: { id: inv.id }, data: { status: 'SENT' } });
    }

    await this.audit.log({
      organizationId: tenant.organizationId,
      actorUserId: tenant.userId,
      action: 'INVOICE_EMAILED',
      entityType: 'Invoice',
      entityId: inv.id,
      details: { to: recipient, status: delivery.status },
    });

    return { invoiceNumber: inv.invoiceNumber, to: recipient, ...delivery };
  }
}

