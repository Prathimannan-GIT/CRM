import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createContactSchema, createCustomerSchema } from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CustomersService } from './customers.service';

@ApiTags('Customers & Contacts')
@ApiBearerAuth()
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async list(
    @CurrentTenant() tenant: TenantContext,
    @Query('search') search?: string,
    @Query('healthStatus') healthStatus?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const res = await this.customersService.list(tenant, {
      search,
      healthStatus,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 25,
    });
    return { message: 'Customers retrieved', data: res.items, meta: res.meta };
  }

  @Post()
  @RequirePermissions(PERMISSIONS.CUSTOMERS_CREATE)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createCustomerSchema)) body: z.infer<typeof createCustomerSchema>,
  ) {
    const data = await this.customersService.create(tenant, body);
    return { message: 'Customer created', data };
  }

  @Get('segments/all')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async segments(@CurrentTenant() tenant: TenantContext) {
    const data = await this.customersService.listSegments(tenant);
    return { message: 'Segments retrieved', data };
  }

  @Post('segments')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async createSegment(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; description?: string; rulesJson?: object },
  ) {
    const data = await this.customersService.createSegment(tenant, body);
    return { message: 'Segment created', data };
  }

  @Post('contacts')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async addContact(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createContactSchema)) body: z.infer<typeof createContactSchema>,
  ) {
    const data = await this.customersService.addContact(tenant, body);
    return { message: 'Contact added', data };
  }

  @Get(':id')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async getOne(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.customersService.getById(tenant, id);
    return { message: 'Customer 360 profile retrieved', data };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async update(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.customersService.update(tenant, id, body);
    return { message: 'Customer updated', data };
  }

  @Get(':id/timeline')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async timeline(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.customersService.getTimeline(tenant, id);
    return { message: 'Customer timeline retrieved', data };
  }

  @Get(':id/relationships')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async relationships(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.customersService.getRelationships(tenant, id);
    return { message: 'Customer relationships retrieved', data };
  }

  @Post(':id/relationships')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async addRelationship(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { relatedCustomerId: string; relationshipType: string; notes?: string },
  ) {
    const data = await this.customersService.addRelationship(tenant, id, body);
    return { message: 'Customer relationship added', data };
  }

  @Get(':id/health')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async health(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.customersService.recalculateHealthAndEffort(tenant, id);
    return { message: 'Customer health score recalculated', data };
  }

  @Post(':id/notes')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async addNote(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { content: string; isPinned?: boolean },
  ) {
    const data = await this.customersService.addNote(tenant, id, body.content, body.isPinned);
    return { message: 'Customer note added', data };
  }

  @Post(':id/interactions')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_EDIT)
  async addInteraction(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { channel: string; direction?: string; subject: string; summary: string; sentiment?: string; departmentHops?: number; repeatedInfoAsk?: boolean },
  ) {
    const data = await this.customersService.addInteraction(tenant, id, body);
    return { message: 'Customer interaction logged', data };
  }

  @Delete(':id')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_DELETE)
  async remove(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.customersService.remove(tenant, id);
    return { message: 'Customer deleted', data };
  }
}

