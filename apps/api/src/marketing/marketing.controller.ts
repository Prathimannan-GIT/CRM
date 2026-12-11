import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, Public, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { MarketingService } from './marketing.service';

@ApiTags('Marketing')
@Controller()
export class MarketingController {
  constructor(private readonly marketingService: MarketingService) {}

  @ApiBearerAuth()
  @Get('marketing/campaigns')
  @RequirePermissions(PERMISSIONS.MARKETING_VIEW)
  async campaigns(@CurrentTenant() tenant: TenantContext) {
    const data = await this.marketingService.listCampaigns(tenant);
    return { message: 'Campaigns retrieved', data };
  }

  @ApiBearerAuth()
  @Post('marketing/campaigns')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  async createCampaign(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; channel: string; budget?: number; subject?: string; content?: string; scheduledAt?: string },
  ) {
    const data = await this.marketingService.createCampaign(tenant, body);
    return { message: 'Campaign created', data };
  }

  @ApiBearerAuth()
  @Patch('marketing/campaigns/:id/status')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  async updateStatus(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('status') status: string) {
    const data = await this.marketingService.updateCampaignStatus(tenant, id, status);
    return { message: 'Campaign status updated', data };
  }

  @ApiBearerAuth()
  @Get('marketing/forms')
  @RequirePermissions(PERMISSIONS.MARKETING_VIEW)
  async forms(@CurrentTenant() tenant: TenantContext) {
    const data = await this.marketingService.listForms(tenant);
    return { message: 'Lead capture forms retrieved', data };
  }

  @ApiBearerAuth()
  @Post('marketing/forms')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  async createForm(@CurrentTenant() tenant: TenantContext, @Body() body: { name: string; fieldsJson?: unknown[] }) {
    const data = await this.marketingService.createForm(tenant, body);
    return { message: 'Marketing form created', data };
  }

  @Public()
  @Post('public/forms/:slug/submit')
  async submitPublicForm(
    @Param('slug') slug: string,
    @Body() body: { firstName: string; lastName?: string; email?: string; phone?: string; companyName?: string },
  ) {
    const data = await this.marketingService.submitPublicForm(slug, body);
    return { message: 'Form submitted successfully', data };
  }

  @ApiBearerAuth()
  @Get('marketing/landing-pages')
  @RequirePermissions(PERMISSIONS.MARKETING_VIEW)
  async landingPages(@CurrentTenant() tenant: TenantContext) {
    const data = await this.marketingService.listLandingPages(tenant);
    return { message: 'Landing pages retrieved', data };
  }

  @ApiBearerAuth()
  @Post('marketing/landing-pages')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  async createLandingPage(@CurrentTenant() tenant: TenantContext, @Body() body: { title: string; blocksJson?: unknown[] }) {
    const data = await this.marketingService.createLandingPage(tenant, body);
    return { message: 'Landing page created', data };
  }

  @ApiBearerAuth()
  @Get('marketing/loyalty')
  @RequirePermissions(PERMISSIONS.MARKETING_VIEW)
  async loyalty(@CurrentTenant() tenant: TenantContext) {
    const data = await this.marketingService.listReferralsAndLoyalty(tenant);
    return { message: 'Referrals and loyalty accounts retrieved', data };
  }

  @ApiBearerAuth()
  @Post('marketing/referrals')
  @RequirePermissions(PERMISSIONS.MARKETING_MANAGE)
  async createReferral(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; rewardType: string; rewardValue: number },
  ) {
    const data = await this.marketingService.createReferralProgram(tenant, body);
    return { message: 'Referral program created', data };
  }
}

