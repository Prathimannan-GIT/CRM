import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { onboardingOrganizationSchema } from '@zyra/validation';
import { PERMISSIONS } from '@zyra/shared-types';
import { z } from 'zod';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  RequirePermissions,
  SkipTenantCheck,
  TenantContext,
} from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgService: OrganizationsService) {}

  @SkipTenantCheck()
  @Get()
  async listMine(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.orgService.listForUser(user.userId);
    return { message: 'Organizations retrieved', data };
  }

  @SkipTenantCheck()
  @Post()
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(onboardingOrganizationSchema)) body: z.infer<typeof onboardingOrganizationSchema>,
  ) {
    const data = await this.orgService.createOrganization(user.userId, body);
    return { message: 'Organization workspace provisioned successfully', data };
  }

  @SkipTenantCheck()
  @Post('invitations/accept')
  async acceptInvite(@CurrentUser() user: AuthenticatedUser, @Body('token') token: string) {
    const data = await this.orgService.acceptInvitation(user.userId, token);
    return { message: 'Invitation accepted', data };
  }

  @SkipTenantCheck()
  @Get(':id')
  async getOne(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    const data = await this.orgService.getOrganization(id, user.userId);
    return { message: 'Organization retrieved', data };
  }

  @Patch(':id')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async update(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name?: string; country?: string; timezone?: string; currencyCode?: string; gstEnabled?: boolean; taxRegistrationNo?: string; logoUrl?: string },
  ) {
    const data = await this.orgService.updateOrganization(tenant.organizationId, tenant.userId, body);
    return { message: 'Organization updated', data };
  }

  @Get(':id/members')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_VIEW)
  async members(@CurrentTenant() tenant: TenantContext) {
    const data = await this.orgService.listMembers(tenant.organizationId);
    return { message: 'Members retrieved', data };
  }

  @Post(':id/members')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async createMember(
    @CurrentTenant() tenant: TenantContext,
    @Body()
    body: {
      fullName: string;
      email: string;
      password?: string;
      roleId?: string;
      roleCode?: string;
      departmentId?: string;
      branchId?: string;
      sendWelcomeEmail?: boolean;
    },
  ) {
    const data = await this.orgService.createDirectMember(tenant.organizationId, tenant.userId, body);
    return {
      message: data.createdNewUser ? 'User account created and added to organization' : 'Existing user added to organization',
      data,
    };
  }

  @Get(':id/invitations')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_VIEW)
  async invitations(@CurrentTenant() tenant: TenantContext) {
    const data = await this.orgService.listInvitations(tenant.organizationId);
    return { message: 'Invitations retrieved', data };
  }

  @Post(':id/invitations')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async invite(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { email: string; roleCode?: string; roleId?: string; departmentId?: string; branchId?: string },
  ) {
    const data = await this.orgService.createInvitation(tenant.organizationId, tenant.userId, body);
    return { message: 'Invitation sent', data };
  }

  @Post(':id/branches')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async createBranch(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; code: string; city?: string; country?: string },
  ) {
    const data = await this.orgService.createBranch(tenant.organizationId, body);
    return { message: 'Branch created', data };
  }

  @Post(':id/departments')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async createDepartment(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; code: string; description?: string; enabledModules?: string[] | null },
  ) {
    const data = await this.orgService.createDepartment(tenant.organizationId, body);
    return { message: 'Department created', data };
  }

  @Patch(':id/departments/:departmentId')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async updateDepartment(
    @CurrentTenant() tenant: TenantContext,
    @Param('departmentId') departmentId: string,
    @Body() body: { name?: string; description?: string; enabledModules?: string[] | null },
  ) {
    const data = await this.orgService.updateDepartment(
      tenant.organizationId,
      tenant.userId,
      departmentId,
      body,
    );
    return { message: 'Department configuration updated', data };
  }

  @Get(':id/roles')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_VIEW)
  async roles(@CurrentTenant() tenant: TenantContext) {
    const data = await this.orgService.listRolesAndPermissions(tenant.organizationId);
    return { message: 'Roles and permissions retrieved', data };
  }

  @Post(':id/roles')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  async createRole(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { name: string; description?: string; recordScope: string; permissionKeys: string[] },
  ) {
    const data = await this.orgService.createCustomRole(tenant.organizationId, tenant.userId, body);
    return { message: 'Custom role created', data };
  }

  @Patch(':id/members/:membershipId/role')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  async assignRole(
    @CurrentTenant() tenant: TenantContext,
    @Param('membershipId') membershipId: string,
    @Body('roleId') roleId: string,
  ) {
    const data = await this.orgService.assignMemberRole(tenant.organizationId, membershipId, roleId);
    return { message: 'Member role updated', data };
  }

  @Patch(':id/members/:membershipId/department')
  @RequirePermissions(PERMISSIONS.EMPLOYEES_MANAGE)
  async assignDepartment(
    @CurrentTenant() tenant: TenantContext,
    @Param('membershipId') membershipId: string,
    @Body('departmentId') departmentId: string | null,
  ) {
    const data = await this.orgService.assignMemberDepartment(
      tenant.organizationId,
      tenant.userId,
      membershipId,
      departmentId ?? null,
    );
    return { message: 'Member department updated', data };
  }

  @Post(':id/support-access')
  @RequirePermissions(PERMISSIONS.ROLES_MANAGE)
  async grantSupportAccess(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { purpose: string; hours?: number },
  ) {
    const data = await this.orgService.grantSupportAccess(
      tenant.organizationId,
      tenant.userId,
      body.purpose || 'Authorized Troubleshooting',
      body.hours || 24,
    );
    return { message: 'Time-limited support access grant created', data };
  }

  @Get(':id/audit-logs')
  @RequirePermissions(PERMISSIONS.AUDIT_VIEW)
  async auditLogs(@CurrentTenant() tenant: TenantContext) {
    const data = await this.orgService.getAuditLogs(tenant.organizationId);
    return { message: 'Audit logs retrieved', data };
  }
}

