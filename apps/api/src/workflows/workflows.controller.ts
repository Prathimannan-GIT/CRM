import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createWorkflowSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { WorkflowsService } from './workflows.service';

@ApiTags('Workflows & Time Machine')
@ApiBearerAuth()
@Controller('workflows')
export class WorkflowsController {
  constructor(private readonly workflowsService: WorkflowsService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.WORKFLOWS_VIEW)
  async list(@CurrentTenant() tenant: TenantContext) {
    const data = await this.workflowsService.list(tenant);
    return { message: 'Workflows retrieved', data };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createWorkflowSchema)) body: z.infer<typeof createWorkflowSchema>,
  ) {
    const data = await this.workflowsService.create(tenant, body);
    return { message: 'Workflow created', data };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async update(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.workflowsService.update(tenant, id, body);
    return { message: 'Workflow updated', data };
  }

  @Post(':id/activate')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async activate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.workflowsService.setActive(tenant, id, true);
    return { message: 'Workflow activated', data };
  }

  @Post(':id/deactivate')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async deactivate(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.workflowsService.setActive(tenant, id, false);
    return { message: 'Workflow deactivated', data };
  }

  @Post(':id/test')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async test(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { payload?: Record<string, unknown> },
  ) {
    const data = await this.workflowsService.executeWorkflow(
      tenant,
      id,
      body.payload || { estimatedValue: 20000, statusCode: 'NEW' },
      { isTestMode: true },
    );
    return { message: 'Workflow test execution completed', data };
  }

  @Post(':id/execute')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async execute(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { payload?: Record<string, unknown> },
  ) {
    const data = await this.workflowsService.executeWorkflow(tenant, id, body.payload || {}, { isTestMode: false });
    return { message: 'Workflow executed', data };
  }

  @Get(':id/executions')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_VIEW)
  async executions(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.workflowsService.listExecutions(tenant, id);
    return { message: 'Workflow execution history retrieved', data };
  }

  @Post(':id/replay')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async replay(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { samplePayload?: Record<string, unknown>; sandboxMode?: boolean },
  ) {
    const data = await this.workflowsService.replayWorkflow(tenant, id, body || {});
    return { message: 'Workflow Time Machine replay completed', data };
  }

  @Post(':id/rollback/:version')
  @RequirePermissions(PERMISSIONS.WORKFLOWS_MANAGE)
  async rollback(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Param('version') version: string) {
    const data = await this.workflowsService.rollbackWorkflow(tenant, id, Number(version));
    return { message: `Workflow rolled back to v${version}`, data };
  }
}

