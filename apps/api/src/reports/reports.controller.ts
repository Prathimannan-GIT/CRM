import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ReportsService } from './reports.service';

@ApiTags('Reports & Business Intelligence')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @RequirePermissions(PERMISSIONS.REPORTS_VIEW)
  async overview(@CurrentTenant() tenant: TenantContext) {
    const data = await this.reportsService.getStandardReports(tenant);
    return { message: 'Standard business reports retrieved', data };
  }

  @Post('custom')
  @RequirePermissions(PERMISSIONS.REPORTS_VIEW)
  async customReport(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { entity: 'LEADS' | 'CUSTOMERS' | 'OPPORTUNITIES' | 'INVOICES' | 'TICKETS' | 'TASKS'; statusFilter?: string; limit?: number },
  ) {
    const data = await this.reportsService.runCustomReport(tenant, body);
    return { message: 'Custom report generated', data };
  }
}

