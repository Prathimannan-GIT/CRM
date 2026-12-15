import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { CommunicationsService } from './communications.service';

@ApiTags('Unified Communication Hub')
@ApiBearerAuth()
@Controller('communications')
export class CommunicationsController {
  constructor(private readonly commsService: CommunicationsService) {}

  @Get('conversations')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_VIEW)
  async conversations(@CurrentTenant() tenant: TenantContext, @Query('channelType') channelType?: string) {
    const data = await this.commsService.listConversations(tenant, channelType);
    return { message: 'Conversations retrieved', data };
  }

  @Post('conversations')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_SEND)
  async createConversation(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { customerId?: string; recipientEmail?: string; channelType: string; subject: string; initialMessage: string },
  ) {
    const data = await this.commsService.createConversation(tenant, body);
    return { message: 'Conversation started', data };
  }

  @Patch('conversations/:id/status')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_SEND)
  async updateStatus(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    const data = await this.commsService.updateConversationStatus(tenant, id, status);
    return { message: 'Conversation status updated', data };
  }

  @Post('conversations/:id/messages')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_SEND)
  async sendMessage(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { body: string; isInternalNote?: boolean },
  ) {
    const data = await this.commsService.sendMessage(tenant, id, body);
    return { message: 'Message processed', data };
  }

  @Get('templates')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_VIEW)
  async templates(@CurrentTenant() tenant: TenantContext) {
    const data = await this.commsService.listTemplates(tenant);
    return { message: 'Message templates retrieved', data };
  }

  @Post('templates')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_SEND)
  async createTemplate(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; category?: string; subject: string; bodyHtml: string },
  ) {
    const data = await this.commsService.createTemplate(tenant, body);
    return { message: 'Template saved', data };
  }

  @Get('calls')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_VIEW)
  async calls(@CurrentTenant() tenant: TenantContext) {
    const data = await this.commsService.listCallLogs(tenant);
    return { message: 'Call logs retrieved', data };
  }

  @Post('calls')
  @RequirePermissions(PERMISSIONS.COMMUNICATIONS_SEND)
  async logCall(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { customerId?: string; direction?: string; phoneNumber: string; durationSeconds: number; outcome: string; notes?: string },
  ) {
    const data = await this.commsService.logCall(tenant, body);
    return { message: 'Call logged', data };
  }
}

