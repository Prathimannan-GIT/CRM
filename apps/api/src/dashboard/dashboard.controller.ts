import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @RequirePermissions(PERMISSIONS.DASHBOARD_VIEW)
  async overview(
    @CurrentTenant() tenant: TenantContext,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('departmentId') departmentId?: string,
    @Query('branchId') branchId?: string,
  ) {
    const data = await this.dashboardService.getOverview(tenant, { startDate, endDate, departmentId, branchId });
    return { message: 'Executive dashboard metrics retrieved', data };
  }

  @Get('layout')
  @RequirePermissions(PERMISSIONS.DASHBOARD_VIEW)
  async getLayout(@CurrentTenant() tenant: TenantContext) {
    const data = await this.dashboardService.getLayout(tenant);
    return { message: 'Dashboard layout retrieved', data };
  }

  @Patch('layout')
  @RequirePermissions(PERMISSIONS.DASHBOARD_VIEW)
  async saveLayout(
    @CurrentTenant() tenant: TenantContext,
    @Body('widgets') widgets: Array<{ widgetKey: string; title: string; position: number; colSpan?: number; isVisible: boolean }>,
  ) {
    const data = await this.dashboardService.saveLayout(tenant, widgets || []);
    return { message: 'Dashboard layout saved', data };
  }
}

