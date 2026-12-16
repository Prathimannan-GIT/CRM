import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createOpportunitySchema, createQuotationSchema } from '@zyra/validation';
import { PERMISSIONS } from '@zyra/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SalesService } from './sales.service';

@ApiTags('Sales & Pipelines')
@ApiBearerAuth()
@Controller()
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Get('pipelines')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async pipelines(@CurrentTenant() tenant: TenantContext) {
    const data = await this.salesService.listPipelines(tenant);
    return { message: 'Pipelines retrieved', data };
  }

  @Post('pipelines')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async createPipeline(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; stages: Array<{ name: string; probability: number; color?: string }> },
  ) {
    const data = await this.salesService.createPipeline(tenant, body);
    return { message: 'Pipeline created', data };
  }

  @Get('opportunities')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async listOpps(
    @CurrentTenant() tenant: TenantContext,
    @Query('status') status?: string,
    @Query('pipelineId') pipelineId?: string,
    @Query('search') search?: string,
  ) {
    const data = await this.salesService.listOpportunities(tenant, { status, pipelineId, search });
    return { message: 'Opportunities retrieved', data };
  }

  @Post('opportunities')
  @RequirePermissions(PERMISSIONS.SALES_CREATE)
  async createOpp(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createOpportunitySchema)) body: z.infer<typeof createOpportunitySchema>,
  ) {
    const data = await this.salesService.createOpportunity(tenant, body);
    return { message: 'Opportunity created', data };
  }

  @Patch('opportunities/:id')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async updateOpp(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.salesService.updateOpportunity(tenant, id, body);
    return { message: 'Opportunity updated', data };
  }

  @Post('opportunities/:id/stage')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async moveStage(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('stageId') stageId: string) {
    const data = await this.salesService.moveStage(tenant, id, stageId);
    return { message: 'Opportunity stage updated', data };
  }

  @Get('products')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async products(@CurrentTenant() tenant: TenantContext) {
    const data = await this.salesService.listProducts(tenant);
    return { message: 'Products retrieved', data };
  }

  @Post('products')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async createProduct(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { sku: string; name: string; category?: string; unitPrice: number; description?: string },
  ) {
    const data = await this.salesService.createProduct(tenant, body);
    return { message: 'Product created', data };
  }

  @Get('services')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async services(@CurrentTenant() tenant: TenantContext) {
    const data = await this.salesService.listServices(tenant);
    return { message: 'Services retrieved', data };
  }

  @Get('quotations')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async quotations(@CurrentTenant() tenant: TenantContext) {
    const data = await this.salesService.listQuotations(tenant);
    return { message: 'Quotations retrieved', data };
  }

  @Post('quotations')
  @RequirePermissions(PERMISSIONS.SALES_CREATE)
  async createQuotation(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createQuotationSchema)) body: z.infer<typeof createQuotationSchema>,
  ) {
    const data = await this.salesService.createQuotation(tenant, body);
    return { message: 'Quotation created', data };
  }

  @Post('quotations/:id/approve')
  @RequirePermissions(PERMISSIONS.DISCOUNTS_APPROVE)
  async approveQuotation(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('approve') approve?: boolean,
  ) {
    const data = await this.salesService.approveQuotation(tenant, id, approve !== false);
    return { message: 'Quotation approval recorded', data };
  }

  @Get('sales/forecast')
  @RequirePermissions(PERMISSIONS.SALES_VIEW)
  async forecast(@CurrentTenant() tenant: TenantContext) {
    const data = await this.salesService.getSalesTargetsAndForecast(tenant);
    return { message: 'Sales forecast retrieved', data };
  }

  @Post('sales/targets')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async createTarget(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { periodLabel: string; targetAmount: number },
  ) {
    const data = await this.salesService.createSalesTarget(tenant, body);
    return { message: 'Sales target saved', data };
  }

  @Post('quotations/:id/send-email')
  @RequirePermissions(PERMISSIONS.SALES_EDIT)
  async sendQuotationEmail(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('toEmail') toEmail?: string,
  ) {
    const data = await this.salesService.sendQuotationEmail(tenant, id, toEmail);
    return {
      message: data.status === 'SENT' ? `Quotation emailed to ${data.to}` : data.error || 'Quotation email processed',
      data,
    };
  }

  @Post('quotations/:id/convert-to-invoice')
  @RequirePermissions(PERMISSIONS.FINANCE_MANAGE)
  async convertQuotationToInvoice(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.salesService.convertQuotationToInvoice(tenant, id);
    return { message: `Invoice ${data.invoiceNumber} created from quotation`, data };
  }
}

