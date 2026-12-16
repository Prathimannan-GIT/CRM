import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zyra/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { CustomReportEntity, ReportsService } from './reports.service';

@ApiTags('Reports & Business Intelligence')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @RequirePermissions(PERMISSIONS.REPORTS_VIEW)
  async overview(
    @CurrentTenant() tenant: TenantContext,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('departmentId') departmentId?: string,
    @Query('branchId') branchId?: string,
  ) {
    const data = await this.reportsService.getStandardReports(tenant, {
      startDate,
      endDate,
      departmentId,
      branchId,
    });
    return { message: 'Standard business reports retrieved', data };
  }

  @Post('custom')
  @RequirePermissions(PERMISSIONS.REPORTS_VIEW)
  async customReport(
    @CurrentTenant() tenant: TenantContext,
    @Body()
    body: {
      entity: CustomReportEntity;
      statusFilter?: string;
      startDate?: string;
      endDate?: string;
      sortDir?: 'asc' | 'desc';
      limit?: number;
    },
  ) {
    const data = await this.reportsService.runCustomReport(tenant, body);
    return { message: 'Custom report generated', data };
  }

  @Post('email')
  @RequirePermissions(PERMISSIONS.REPORTS_VIEW)
  async emailReport(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { toEmail: string; title: string; rows?: Array<Record<string, unknown>> },
  ) {
    const data = await this.reportsService.emailReport(tenant, body);
    return {
      message: data.status === 'SENT' ? `Report emailed to ${data.to}` : data.error || 'Report email processed',
      data,
    };
  }
}
