import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { INDUSTRY_DNA_PACKS, PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, Public, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';

@ApiTags('Zara Industry DNA')
@Controller('industry')
export class IndustryController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('templates')
  async templates() {
    return { message: 'Industry DNA templates retrieved', data: INDUSTRY_DNA_PACKS };
  }

  @ApiBearerAuth()
  @Get('configuration')
  @RequirePermissions(PERMISSIONS.DASHBOARD_VIEW)
  async getConfig(@CurrentTenant() tenant: TenantContext) {
    const [org, settings, modules, customFields] = await Promise.all([
      this.prisma.organization.findUnique({ where: { id: tenant.organizationId }, select: { id: true, name: true, industryCode: true } }),
      this.prisma.organizationSetting.findUnique({ where: { organizationId: tenant.organizationId } }),
      this.prisma.industryModuleConfig.findMany({ where: { organizationId: tenant.organizationId } }),
      this.prisma.customField.findMany({ where: { organizationId: tenant.organizationId } }),
    ]);
    return { message: 'Industry configuration retrieved', data: { org, settings, modules, customFields } };
  }

  @ApiBearerAuth()
  @Patch('configuration')
  @RequirePermissions(PERMISSIONS.INDUSTRY_MANAGE)
  async updateConfig(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { industryCode?: string; terminology?: Record<string, string>; enabledModules?: string[] },
  ) {
    if (body.industryCode) {
      await this.prisma.organization.update({
        where: { id: tenant.organizationId },
        data: { industryCode: body.industryCode },
      });
    }
    if (body.terminology || body.enabledModules) {
      await this.prisma.organizationSetting.updateMany({
        where: { organizationId: tenant.organizationId },
        data: {
          ...(body.terminology ? { terminologyJson: body.terminology } : {}),
          ...(body.enabledModules ? { enabledModulesJson: body.enabledModules } : {}),
        },
      });
    }
    if (body.enabledModules) {
      const allKeys = ['dashboard', 'leads', 'customers', 'sales', 'marketing', 'support', 'tasks', 'finance', 'reports', 'calendar', 'documents', 'communications', 'inventory', 'workflows', 'ai', 'integrations'];
      for (const key of allKeys) {
        await this.prisma.industryModuleConfig.upsert({
          where: { organizationId_moduleKey: { organizationId: tenant.organizationId, moduleKey: key } },
          update: { isEnabled: body.enabledModules.includes(key) },
          create: { organizationId: tenant.organizationId, moduleKey: key, displayName: key.toUpperCase(), isEnabled: body.enabledModules.includes(key) },
        });
      }
    }
    return this.getConfig(tenant);
  }

  @ApiBearerAuth()
  @Post('custom-fields')
  @RequirePermissions(PERMISSIONS.INDUSTRY_MANAGE)
  async createCustomField(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { entityType: string; key: string; label: string; fieldType: string; options?: string[]; isRequired?: boolean },
  ) {
    const cleanKey = body.key.toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    const data = await this.prisma.customField.create({
      data: {
        organizationId: tenant.organizationId,
        entityType: body.entityType.toUpperCase(),
        key: cleanKey,
        label: body.label,
        fieldType: body.fieldType.toUpperCase(),
        optionsJson: body.options || [],
        isRequired: Boolean(body.isRequired),
      },
    });
    return { message: 'Custom field created', data };
  }
}

