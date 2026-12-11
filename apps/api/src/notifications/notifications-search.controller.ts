import { Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, TenantContext } from '../common/decorators/auth.decorators';
import { PrismaService } from '../database/prisma.service';

@ApiTags('Notifications & Universal Search')
@ApiBearerAuth()
@Controller()
export class NotificationsAndSearchController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('notifications')
  async listNotifications(@CurrentTenant() tenant: TenantContext) {
    const items = await this.prisma.systemNotification.findMany({
      where: { organizationId: tenant.organizationId, userId: tenant.userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    });
    const unreadCount = items.filter((n) => !n.readAt).length;
    return { message: 'Notifications retrieved', data: { items, unreadCount } };
  }

  @Patch('notifications/:id/read')
  async markRead(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    await this.prisma.systemNotification.updateMany({
      where: { id, organizationId: tenant.organizationId, userId: tenant.userId },
      data: { readAt: new Date() },
    });
    return { message: 'Notification marked as read', data: { id } };
  }

  @Post('notifications/read-all')
  async markAllRead(@CurrentTenant() tenant: TenantContext) {
    await this.prisma.systemNotification.updateMany({
      where: { organizationId: tenant.organizationId, userId: tenant.userId, readAt: null },
      data: { readAt: new Date() },
    });
    return { message: 'All notifications marked as read', data: { ok: true } };
  }

  @Get('search')
  async universalSearch(@CurrentTenant() tenant: TenantContext, @Query('q') q = '') {
    const term = q.trim();
    if (!term) {
      return { message: 'Empty search query', data: { leads: [], customers: [], opportunities: [], tasks: [], tickets: [], invoices: [], documents: [], employees: [] } };
    }
    const orgId = tenant.organizationId;
    const perms = new Set(tenant.permissions);

    const [leads, customers, opportunities, tasks, tickets, invoices, documents, employees] = await Promise.all([
      perms.has(PERMISSIONS.LEADS_VIEW)
        ? this.prisma.lead.findMany({
            where: {
              organizationId: orgId,
              deletedAt: null,
              OR: [
                { firstName: { contains: term, mode: 'insensitive' } },
                { lastName: { contains: term, mode: 'insensitive' } },
                { companyName: { contains: term, mode: 'insensitive' } },
                { email: { contains: term, mode: 'insensitive' } },
              ],
            },
            take: 5,
            select: { id: true, firstName: true, lastName: true, companyName: true, statusCode: true },
          })
        : [],
      perms.has(PERMISSIONS.CUSTOMERS_VIEW)
        ? this.prisma.customer.findMany({
            where: {
              organizationId: orgId,
              deletedAt: null,
              OR: [
                { name: { contains: term, mode: 'insensitive' } },
                { email: { contains: term, mode: 'insensitive' } },
              ],
            },
            take: 5,
            select: { id: true, name: true, email: true, healthStatus: true },
          })
        : [],
      perms.has(PERMISSIONS.SALES_VIEW)
        ? this.prisma.opportunity.findMany({
            where: { organizationId: orgId, deletedAt: null, title: { contains: term, mode: 'insensitive' } },
            take: 5,
            select: { id: true, title: true, value: true, status: true },
          })
        : [],
      perms.has(PERMISSIONS.TASKS_VIEW)
        ? this.prisma.task.findMany({
            where: { organizationId: orgId, deletedAt: null, title: { contains: term, mode: 'insensitive' } },
            take: 5,
            select: { id: true, title: true, status: true, priority: true },
          })
        : [],
      perms.has(PERMISSIONS.SUPPORT_VIEW)
        ? this.prisma.supportTicket.findMany({
            where: {
              organizationId: orgId,
              deletedAt: null,
              OR: [
                { subject: { contains: term, mode: 'insensitive' } },
                { ticketNumber: { contains: term, mode: 'insensitive' } },
              ],
            },
            take: 5,
            select: { id: true, ticketNumber: true, subject: true, status: true },
          })
        : [],
      perms.has(PERMISSIONS.FINANCE_VIEW)
        ? this.prisma.invoice.findMany({
            where: { organizationId: orgId, invoiceNumber: { contains: term, mode: 'insensitive' } },
            take: 5,
            select: { id: true, invoiceNumber: true, totalAmount: true, status: true },
          })
        : [],
      perms.has(PERMISSIONS.DOCUMENTS_VIEW)
        ? this.prisma.document.findMany({
            where: { organizationId: orgId, deletedAt: null, title: { contains: term, mode: 'insensitive' } },
            take: 5,
            select: { id: true, title: true, folder: true },
          })
        : [],
      perms.has(PERMISSIONS.EMPLOYEES_VIEW)
        ? this.prisma.organizationMembership.findMany({
            where: { organizationId: orgId, user: { fullName: { contains: term, mode: 'insensitive' } } },
            take: 5,
            select: { userId: true, user: { select: { fullName: true, email: true } } },
          })
        : [],
    ]);

    return {
      message: 'Universal search results retrieved',
      data: { leads, customers, opportunities, tasks, tickets, invoices, documents, employees },
    };
  }
}

