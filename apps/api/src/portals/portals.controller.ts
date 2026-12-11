import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { PortalsService } from './portals.service';

@ApiTags('Customer & Partner Portals')
@ApiBearerAuth()
@Controller('portal')
export class PortalsController {
  constructor(private readonly portalsService: PortalsService) {}

  @Get('customer/summary')
  @RequirePermissions(PERMISSIONS.PORTAL_CUSTOMER)
  async customerSummary(@CurrentTenant() tenant: TenantContext) {
    const data = await this.portalsService.getCustomerPortalSummary(tenant);
    return { message: 'Customer portal data retrieved', data };
  }

  @Post('customer/quotations/:id/decision')
  @RequirePermissions(PERMISSIONS.PORTAL_CUSTOMER)
  async approveQuote(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('approve') approve: boolean,
  ) {
    const data = await this.portalsService.approvePortalQuotation(tenant, id, Boolean(approve));
    return { message: 'Quotation decision recorded', data };
  }

  @Post('customer/tickets')
  @RequirePermissions(PERMISSIONS.PORTAL_CUSTOMER)
  async createTicket(@CurrentTenant() tenant: TenantContext, @Body() body: { subject: string; description: string }) {
    const data = await this.portalsService.createPortalTicket(tenant, body);
    return { message: 'Support ticket submitted', data };
  }

  @Post('customer/feedback')
  @RequirePermissions(PERMISSIONS.PORTAL_CUSTOMER)
  async feedback(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { ticketId?: string; rating: number; comment?: string },
  ) {
    const data = await this.portalsService.submitFeedback(tenant, body);
    return { message: 'Feedback submitted', data };
  }

  @Get('partner/summary')
  @RequirePermissions(PERMISSIONS.PORTAL_PARTNER)
  async partnerSummary(@CurrentTenant() tenant: TenantContext) {
    const data = await this.portalsService.getPartnerPortalSummary(tenant);
    return { message: 'Partner portal data retrieved', data };
  }

  @Patch('partner/orders/:id/status')
  @RequirePermissions(PERMISSIONS.PORTAL_PARTNER)
  async updatePartnerOrder(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    const data = await this.portalsService.updatePartnerOrderStatus(tenant, id, status);
    return { message: 'Order status updated', data };
  }
}

