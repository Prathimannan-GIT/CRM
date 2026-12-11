import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createTicketSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SupportService } from './support.service';

@ApiTags('Support & Helpdesk')
@ApiBearerAuth()
@Controller()
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('tickets')
  @RequirePermissions(PERMISSIONS.SUPPORT_VIEW)
  async list(
    @CurrentTenant() tenant: TenantContext,
    @Query('status') status?: string,
    @Query('priorityLevel') priorityLevel?: string,
  ) {
    const data = await this.supportService.listTickets(tenant, { status, priorityLevel });
    return { message: 'Support tickets retrieved', data };
  }

  @Post('tickets')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createTicketSchema)) body: z.infer<typeof createTicketSchema>,
  ) {
    const data = await this.supportService.createTicket(tenant, body);
    return { message: 'Support ticket created', data };
  }

  @Patch('tickets/:id')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async update(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.supportService.updateTicket(tenant, id, body);
    return { message: 'Support ticket updated', data };
  }

  @Post('tickets/:id/assign')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async assign(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('assignedToUserId') userId: string) {
    const data = await this.supportService.assignTicket(tenant, id, userId);
    return { message: 'Ticket assigned', data };
  }

  @Post('tickets/:id/escalate')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async escalate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('reason') reason: string) {
    const data = await this.supportService.escalateTicket(tenant, id, reason);
    return { message: 'Ticket escalated', data };
  }

  @Post('tickets/:id/resolve')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async resolve(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('resolutionNote') note?: string) {
    const data = await this.supportService.resolveTicket(tenant, id, note);
    return { message: 'Ticket resolved', data };
  }

  @Post('tickets/:id/comments')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async comment(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { body: string; isInternal?: boolean },
  ) {
    const data = await this.supportService.addComment(tenant, id, body.body, Boolean(body.isInternal));
    return { message: 'Comment added', data };
  }

  @Get('knowledge-base')
  @RequirePermissions(PERMISSIONS.SUPPORT_VIEW)
  async kb(@CurrentTenant() tenant: TenantContext) {
    const data = await this.supportService.listKnowledgeBase(tenant);
    return { message: 'Knowledge articles retrieved', data };
  }

  @Post('knowledge-base')
  @RequirePermissions(PERMISSIONS.SUPPORT_MANAGE)
  async createKb(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { title: string; category?: string; content: string; isPublic?: boolean },
  ) {
    const data = await this.supportService.createKnowledgeArticle(tenant, body);
    return { message: 'Knowledge article published', data };
  }

  @Get('sla-policies')
  @RequirePermissions(PERMISSIONS.SUPPORT_VIEW)
  async slas(@CurrentTenant() tenant: TenantContext) {
    const data = await this.supportService.listSlaPolicies(tenant);
    return { message: 'SLA policies retrieved', data };
  }
}

