import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createLeadSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { LeadsService } from './leads.service';

@ApiTags('Leads')
@ApiBearerAuth()
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.LEADS_VIEW)
  async list(
    @CurrentTenant() tenant: TenantContext,
    @Query('search') search?: string,
    @Query('statusCode') statusCode?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const res = await this.leadsService.list(tenant, {
      search,
      statusCode,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 25,
    });
    return { message: 'Leads retrieved', data: res.items, meta: res.meta };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.LEADS_CREATE)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createLeadSchema)) body: z.infer<typeof createLeadSchema>,
  ) {
    const data = await this.leadsService.create(tenant, body);
    return { message: 'Lead created', data };
  }

  @Post('import')
  @RequirePermissions(PERMISSIONS.LEADS_CREATE)
  async importRows(
    @CurrentTenant() tenant: TenantContext,
    @Body('rows') rows: Array<{ firstName: string; lastName?: string; email?: string; phone?: string; companyName?: string; estimatedValue?: number }>,
  ) {
    const data = await this.leadsService.importLeads(tenant, rows || []);
    return { message: 'Lead import processed', data };
  }

  @Post('bulk')
  @RequirePermissions(PERMISSIONS.LEADS_EDIT)
  async bulk(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { ids: string[]; action: 'ASSIGN' | 'STATUS' | 'DELETE'; assignedToUserId?: string; statusCode?: string },
  ) {
    const data = await this.leadsService.bulkAction(tenant, body);
    return { message: 'Bulk lead action completed', data };
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.LEADS_VIEW)
  async getOne(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.leadsService.getById(tenant, id);
    return { message: 'Lead retrieved', data };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.LEADS_EDIT)
  async update(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.leadsService.update(tenant, id, body);
    return { message: 'Lead updated', data };
  }

  @Post(':id/activities')
  @RequirePermissions(PERMISSIONS.LEADS_EDIT)
  async addActivity(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { activityType: string; summary: string },
  ) {
    const data = await this.leadsService.addActivity(tenant, id, body);
    return { message: 'Activity logged', data };
  }

  @Post(':id/convert')
  @RequirePermissions(PERMISSIONS.LEADS_CONVERT)
  async convert(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { createOpportunity?: boolean; opportunityTitle?: string; opportunityValue?: number },
  ) {
    const data = await this.leadsService.convertToCustomer(tenant, id, body || {});
    return { message: 'Lead converted to customer', data };
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.LEADS_DELETE)
  async remove(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.leadsService.remove(tenant, id);
    return { message: 'Lead deleted', data };
  }
}

