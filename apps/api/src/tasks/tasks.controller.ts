import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createTaskSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { TasksService } from './tasks.service';

@ApiTags('Tasks & Projects')
@ApiBearerAuth()
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('projects')
  @RequirePermissions(PERMISSIONS.TASKS_VIEW)
  async projects(@CurrentTenant() tenant: TenantContext) {
    const data = await this.tasksService.listProjects(tenant);
    return { message: 'Projects retrieved', data };
  }

  @Post('projects')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async createProject(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; description?: string; customerId?: string; startDate?: string; dueDate?: string },
  ) {
    const data = await this.tasksService.createProject(tenant, body);
    return { message: 'Project created', data };
  }

  @Get('tasks')
  @RequirePermissions(PERMISSIONS.TASKS_VIEW)
  async list(
    @CurrentTenant() tenant: TenantContext,
    @Query('status') status?: string,
    @Query('projectId') projectId?: string,
    @Query('priority') priority?: string,
  ) {
    const data = await this.tasksService.list(tenant, { status, projectId, priority });
    return { message: 'Tasks retrieved', data };
  }

  @Get('tasks/workload')
  @RequirePermissions(PERMISSIONS.TASKS_VIEW)
  async workload(@CurrentTenant() tenant: TenantContext) {
    const data = await this.tasksService.getWorkload(tenant);
    return { message: 'Team workload retrieved', data };
  }

  @Post('tasks')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createTaskSchema)) body: z.infer<typeof createTaskSchema>,
  ) {
    const data = await this.tasksService.create(tenant, body);
    return { message: 'Task created', data };
  }

  @Patch('tasks/:id')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async update(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.tasksService.update(tenant, id, body);
    return { message: 'Task updated', data };
  }

  @Post('tasks/:id/assign')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async assign(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('assignedToUserId') userId: string) {
    const data = await this.tasksService.assign(tenant, id, userId);
    return { message: 'Task assigned', data };
  }

  @Post('tasks/:id/comments')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async comment(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body('body') body: string) {
    const data = await this.tasksService.addComment(tenant, id, body);
    return { message: 'Comment posted', data };
  }

  @Patch('tasks/subtasks/:subtaskId')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async toggleSubtask(
    @CurrentTenant() tenant: TenantContext,
    @Param('subtaskId') subtaskId: string,
    @Body('completed') completed: boolean,
  ) {
    const data = await this.tasksService.toggleSubtask(tenant, subtaskId, Boolean(completed));
    return { message: 'Subtask updated', data };
  }

  @Post('tasks/:id/dependencies')
  @RequirePermissions(PERMISSIONS.TASKS_MANAGE)
  async addDependency(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('dependsOnTaskId') dependsOnTaskId: string,
  ) {
    const data = await this.tasksService.addDependency(tenant, id, dependsOnTaskId);
    return { message: 'Dependency added', data };
  }
}

