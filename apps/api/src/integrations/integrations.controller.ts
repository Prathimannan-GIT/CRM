import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zyra/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { IntegrationsService } from './integrations.service';

@ApiTags('Integrations & Developer Platform')
@ApiBearerAuth()
@Controller('integrations')
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async list(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.listIntegrations(tenant);
    return { message: 'Integrations marketplace retrieved', data };
  }

  @Post(':providerCode/configure')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async configure(
    @CurrentTenant() tenant: TenantContext,
    @Param('providerCode') providerCode: string,
    @Body() body: { mode?: 'SANDBOX' | 'LIVE'; config?: Record<string, unknown>; secrets?: Record<string, string> },
  ) {
    const data = await this.integrationsService.configureIntegration(tenant, providerCode, body);
    return { message: 'Integration configured', data };
  }

  @Get('api-keys')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async apiKeys(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.listApiKeys(tenant);
    return { message: 'API keys retrieved', data };
  }

  @Post('api-keys')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async createApiKey(@CurrentTenant() tenant: TenantContext, @Body() body: { name: string; scopes?: string[] }) {
    const data = await this.integrationsService.createApiKey(tenant, body);
    return { message: 'API key generated (copy secret now)', data };
  }

  @Delete('api-keys/:id')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async revokeApiKey(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.integrationsService.revokeApiKey(tenant, id);
    return { message: 'API key revoked', data };
  }

  @Get('webhooks')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async webhooks(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.listWebhooks(tenant);
    return { message: 'Webhooks retrieved', data };
  }

  @Post('webhooks')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async createWebhook(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; targetUrl: string; events: string[] },
  ) {
    const data = await this.integrationsService.createWebhook(tenant, body);
    return { message: 'Webhook endpoint registered', data };
  }

  @Post('webhooks/:id/test')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async testWebhook(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.integrationsService.testWebhook(tenant, id);
    return { message: 'Webhook signature test executed', data };
  }

  @Get('custom-modules')
  @RequirePermissions(PERMISSIONS.INDUSTRY_MANAGE)
  async customModules(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.listCustomModules(tenant);
    return { message: 'Custom modules retrieved', data };
  }

  @Post('custom-modules')
  @RequirePermissions(PERMISSIONS.INDUSTRY_MANAGE)
  async createCustomModule(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; description?: string; fields: Array<{ key: string; label: string; type: string }> },
  ) {
    const data = await this.integrationsService.createCustomModule(tenant, body);
    return { message: 'Custom module created', data };
  }

  @Get('smtp/status')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async smtpStatus(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.getSmtpSummary(tenant);
    return { message: 'SMTP status retrieved', data };
  }

  @Post('smtp/test')
  @RequirePermissions(PERMISSIONS.INTEGRATIONS_MANAGE)
  async testSmtp(
    @CurrentTenant() tenant: TenantContext,
    @Body()
    body: {
      toEmail: string;
      transport?: 'SMTP' | 'BREVO_API' | 'RESEND_API';
      host?: string;
      port?: number;
      secure?: boolean;
      user?: string;
      pass?: string;
      fromEmail?: string;
    },
  ) {
    const data = await this.integrationsService.testSmtp(tenant, body);
    return {
      message: data.status === 'SENT' ? 'Test email delivered successfully' : data.error || 'SMTP test notice',
      data,
    };
  }

  @Get('mail-logs')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_VIEW)
  async mailLogs(@CurrentTenant() tenant: TenantContext) {
    const data = await this.integrationsService.listMailLogs(tenant);
    return { message: 'Mail delivery logs retrieved', data };
  }
}

