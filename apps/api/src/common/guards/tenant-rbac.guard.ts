import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionKey, RecordScope } from '@zara/shared-types';
import { PrismaService } from '../../database/prisma.service';
import {
  AuthenticatedUser,
  IS_PUBLIC_KEY,
  PERMISSIONS_KEY,
  PLATFORM_ADMIN_KEY,
  SKIP_TENANT_KEY,
  TenantContext,
} from '../decorators/auth.decorators';

export type { TenantContext };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPE_RANK: Record<RecordScope, number> = {
  ALL: 4,
  BRANCH: 3,
  DEPARTMENT: 2,
  OWN: 1,
};

@Injectable()
export class TenantRbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest();
    const user: AuthenticatedUser | undefined = req.user;
    if (!user) return false;

    const platformAdminOnly = this.reflector.getAllAndOverride<boolean>(PLATFORM_ADMIN_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (platformAdminOnly) {
      if (!user.isPlatformAdmin) {
        throw new ForbiddenException('Platform Super Admin privileges required');
      }
      return true;
    }

    const skipTenant = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipTenant) return true;

    const rawOrgId =
      (req.headers['x-organization-id'] as string | undefined) ||
      (req.params?.organizationId as string | undefined);

    if (!rawOrgId) {
      throw new BadRequestException('X-Organization-Id header is required for tenant operations');
    }
    if (!UUID_REGEX.test(rawOrgId)) {
      throw new BadRequestException('Invalid X-Organization-Id format');
    }

    const org = await this.prisma.organization.findFirst({
      where: { id: rawOrgId, deletedAt: null },
      select: { id: true, status: true, currencyCode: true },
    });
    if (!org) {
      throw new ForbiddenException('Organization not found or access denied');
    }
    if (org.status !== 'ACTIVE') {
      throw new ForbiddenException('Organization workspace is suspended');
    }

    const membership = await this.prisma.organizationMembership.findUnique({
      where: {
        organizationId_userId: {
          organizationId: rawOrgId,
          userId: user.userId,
        },
      },
      include: {
        roleAssignments: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!membership || membership.status !== 'ACTIVE') {
      // Check if Platform Super Admin holds an explicit, active, unexpired SupportAccessGrant
      if (user.isPlatformAdmin) {
        const grant = await this.prisma.supportAccessGrant.findFirst({
          where: {
            organizationId: rawOrgId,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            OR: [{ platformAdminId: user.userId }, { platformAdminId: null }],
          },
        });
        if (grant) {
          await this.prisma.auditLog.create({
            data: {
              organizationId: rawOrgId,
              actorUserId: user.userId,
              action: 'SUPPORT_ACCESS_USED',
              entityType: 'Organization',
              entityId: rawOrgId,
              detailsJson: { grantId: grant.id, purpose: grant.purpose, path: req.url },
            },
          });
          const tenantCtx: TenantContext = {
            organizationId: rawOrgId,
            membershipId: null,
            userId: user.userId,
            branchId: null,
            departmentId: null,
            roles: ['SUPPORT_GRANT'],
            permissions: ['dashboard:view', 'customers:view', 'support:view'],
            recordScope: 'ALL',
            currencyCode: org.currencyCode,
            isSupportAccessGrant: true,
          };
          req.tenant = tenantCtx;
          return true;
        }
      }
      throw new ForbiddenException('Cross-tenant access denied: not an active member of this organization');
    }

    const roles: string[] = [];
    const permissionSet = new Set<string>();
    let bestScope: RecordScope = 'OWN';

    for (const assignment of membership.roleAssignments) {
      roles.push(assignment.role.code);
      const scope = (assignment.role.recordScope as RecordScope) || 'OWN';
      if ((SCOPE_RANK[scope] || 1) > SCOPE_RANK[bestScope]) {
        bestScope = scope;
      }
      for (const rp of assignment.role.rolePermissions) {
        permissionSet.add(rp.permission.key);
      }
    }

    const requiredPermissions = this.reflector.getAllAndOverride<PermissionKey[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (requiredPermissions && requiredPermissions.length > 0) {
      const missing = requiredPermissions.filter((perm) => !permissionSet.has(perm));
      if (missing.length > 0) {
        throw new ForbiddenException(`Insufficient permissions: missing ${missing.join(', ')}`);
      }
    }

    const tenantCtx: TenantContext = {
      organizationId: rawOrgId,
      membershipId: membership.id,
      userId: user.userId,
      branchId: membership.branchId,
      departmentId: membership.departmentId,
      roles,
      permissions: Array.from(permissionSet),
      recordScope: bestScope,
      currencyCode: org.currencyCode,
      isSupportAccessGrant: false,
    };

    req.tenant = tenantCtx;
    return true;
  }
}

export function buildRecordScopeFilter(
  tenant: TenantContext,
  ownerField = 'assignedToUserId',
): Record<string, unknown> {
  if (tenant.recordScope === 'ALL') {
    return { organizationId: tenant.organizationId };
  }
  if (tenant.recordScope === 'BRANCH' && tenant.branchId) {
    return { organizationId: tenant.organizationId, branchId: tenant.branchId };
  }
  if (tenant.recordScope === 'DEPARTMENT' && tenant.departmentId) {
    return { organizationId: tenant.organizationId, departmentId: tenant.departmentId };
  }
  return {
    organizationId: tenant.organizationId,
    [ownerField]: tenant.userId,
  };
}
