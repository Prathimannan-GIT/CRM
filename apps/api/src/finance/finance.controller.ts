import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createInvoiceSchema, recordPaymentSchema } from '@zyra/validation';
import { PERMISSIONS } from '@zyra/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { FinanceService } from './finance.service';

@ApiTags('Finance & Billing')
@ApiBearerAuth()
@Controller()
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('invoices')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async listInvoices(@CurrentTenant() tenant: TenantContext, @Query('status') status?: string) {
    const data = await this.financeService.listInvoices(tenant, status);
    return { message: 'Invoices retrieved', data };
  }

  @Post('invoices')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async createInvoice(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createInvoiceSchema)) body: z.infer<typeof createInvoiceSchema>,
  ) {
    const data = await this.financeService.createInvoice(tenant, body);
    return { message: 'Invoice created', data };
  }

  @Get('invoices/:id')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async getInvoice(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.financeService.getInvoiceById(tenant, id);
    return { message: 'Invoice retrieved', data };
  }

  @Post('invoices/:id/payments')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async recordPayment(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(recordPaymentSchema)) body: z.infer<typeof recordPaymentSchema>,
  ) {
    const data = await this.financeService.recordPayment(tenant, id, body);
    return { message: 'Payment recorded successfully', data };
  }

  @Post('invoices/:id/credit-notes')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async issueCreditNote(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { amount: number; reason: string },
  ) {
    const data = await this.financeService.issueCreditNote(tenant, id, Number(body.amount), body.reason || 'Adjustment');
    return { message: 'Credit note issued', data };
  }

  @Get('payments')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async listPayments(@CurrentTenant() tenant: TenantContext) {
    const data = await this.financeService.listPayments(tenant);
    return { message: 'Payments retrieved', data };
  }

  @Get('finance/taxes')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async taxes(@CurrentTenant() tenant: TenantContext) {
    const data = await this.financeService.listTaxConfigs(tenant);
    return { message: 'Tax configurations retrieved', data };
  }

  @Post('finance/taxes')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async createTax(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; taxType: string; ratePercent: number; cgstPercent?: number; sgstPercent?: number; igstPercent?: number },
  ) {
    const data = await this.financeService.createTaxConfig(tenant, body);
    return { message: 'Tax configuration saved', data };
  }

  @Get('finance/reports')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async reports(@CurrentTenant() tenant: TenantContext) {
    const data = await this.financeService.getFinanceReports(tenant);
    return { message: 'Financial summary retrieved', data };
  }

  @Post('invoices/:id/send-email')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async sendInvoiceEmail(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('toEmail') toEmail?: string,
  ) {
    const data = await this.financeService.sendInvoiceEmail(tenant, id, toEmail);
    return {
      message: data.status === 'SENT' ? `Invoice emailed to ${data.to}` : data.error || 'Invoice email recorded',
      data,
    };
  }
}

