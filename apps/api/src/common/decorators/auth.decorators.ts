import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { PermissionKey, RecordScope } from '@zara/shared-types';

export const IS_PUBLIC_KEY = 'isPublic';
export const PERMISSIONS_KEY = 'requiredPermissions';
export const PLATFORM_ADMIN_KEY = 'platformAdminOnly';
export const SKIP_TENANT_KEY = 'skipTenantCheck';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const RequirePermissions = (...permissions: PermissionKey[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
export const PlatformAdminOnly = () => SetMetadata(PLATFORM_ADMIN_KEY, true);
export const SkipTenantCheck = () => SetMetadata(SKIP_TENANT_KEY, true);

export interface AuthenticatedUser {
  userId: string;
  email: string;
  fullName: string;
  sessionId: string;
  isPlatformAdmin: boolean;
}

export interface TenantContext {
  organizationId: string;
  membershipId: string | null;
  userId: string;
  branchId: string | null;
  departmentId: string | null;
  roles: string[];
  permissions: string[];
  recordScope: RecordScope;
  currencyCode: string;
  isSupportAccessGrant: boolean;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): TenantContext => {
    const request = ctx.switchToHttp().getRequest();
    return request.tenant;
  },
);

