import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { aiChatSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AiService } from './ai.service';

@ApiTags('Zara AI Intelligence')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @RequirePermissions(PERMISSIONS.AI_USE)
  async chat(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(aiChatSchema)) body: z.infer<typeof aiChatSchema>,
  ) {
    const data = await this.aiService.chat(tenant, body.prompt, body.confirmedAction);
    return { message: 'Zara AI response generated', data };
  }

  @Post('customer-summary')
  @RequirePermissions(PERMISSIONS.AI_USE, PERMISSIONS.CUSTOMERS_VIEW)
  async customerSummary(@CurrentTenant() tenant: TenantContext, @Body('customerId') customerId: string) {
    const data = await this.aiService.customerSummary(tenant, customerId);
    return { message: 'Customer intelligence summary generated', data };
  }

  @Post('lead-insights')
  @RequirePermissions(PERMISSIONS.AI_USE, PERMISSIONS.LEADS_VIEW)
  async leadInsights(@CurrentTenant() tenant: TenantContext) {
    const data = await this.aiService.chat(tenant, 'Show me the leads that have not received a follow-up in seven days');
    return { message: 'Lead insights generated', data };
  }

  @Post('business-insights')
  @RequirePermissions(PERMISSIONS.AI_USE)
  async businessInsights(@CurrentTenant() tenant: TenantContext) {
    const data = await this.aiService.chat(tenant, 'Which customers are at risk of leaving and which deals should we prioritize?');
    return { message: 'Business insights generated', data };
  }

  @Post('report-generation')
  @RequirePermissions(PERMISSIONS.AI_USE)
  async reportGeneration(@CurrentTenant() tenant: TenantContext, @Body('prompt') prompt: string) {
    const data = await this.aiService.chat(tenant, prompt || 'Create a report showing revenue and pipeline deals');
    return { message: 'AI report generated', data };
  }

  @Post('draft')
  @RequirePermissions(PERMISSIONS.AI_USE)
  async draft(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { purpose: string; recipientName?: string; context?: string },
  ) {
    const data = await this.aiService.draftEmailOrProposal(tenant, body);
    return { message: 'Draft generated', data };
  }

  @Post('reindex')
  @RequirePermissions(PERMISSIONS.AI_MANAGE)
  async reindex(@CurrentTenant() tenant: TenantContext) {
    const data = await this.aiService.indexTenantKnowledge(tenant);
    return { message: 'RAG knowledge embeddings refreshed', data };
  }

  @Get('usage')
  @RequirePermissions(PERMISSIONS.AI_USE)
  async usage(@CurrentTenant() tenant: TenantContext) {
    const data = await this.aiService.getUsageAndConfig(tenant);
    return { message: 'AI usage & provider configuration retrieved', data };
  }

  @Post('providers')
  @RequirePermissions(PERMISSIONS.AI_MANAGE)
  async configureProvider(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { provider: string; model: string; apiKey?: string; isDefault?: boolean },
  ) {
    const data = await this.aiService.configureProvider(tenant, body);
    return { message: 'AI provider configured', data };
  }
}

