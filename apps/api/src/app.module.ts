import { Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './database/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';
import { QueueModule } from './queue/queue.module';
import { StorageModule } from './storage/storage.module';
import { AuditService } from './common/services/audit.service';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { TenantRbacGuard } from './common/guards/tenant-rbac.guard';
import { ResponseInterceptor } from './common/http/response.interceptor';
import { GlobalExceptionFilter } from './common/http/http-exception.filter';
import { HealthController } from './health.controller';
import { PublicController } from './public/public.controller';
import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { LeadsModule } from './leads/leads.module';
import { CustomersModule } from './customers/customers.module';
import { SalesModule } from './sales/sales.module';
import { TasksModule } from './tasks/tasks.module';
import { CalendarModule } from './calendar/calendar.module';
import { MarketingModule } from './marketing/marketing.module';
import { SupportModule } from './support/support.module';
import { FinanceModule } from './finance/finance.module';
import { DocumentsModule } from './documents/documents.module';
import { CommunicationsModule } from './communications/communications.module';
import { InventoryModule } from './inventory/inventory.module';
import { ReportsModule } from './reports/reports.module';
import { NotificationsModule } from './notifications/notifications.module';
import { WorkflowsModule } from './workflows/workflows.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { PortalsModule } from './portals/portals.module';
import { BillingModule } from './billing/billing.module';
import { AdminModule } from './admin/admin.module';
import { IndustryModule } from './industry/industry.module';
import { AiModule } from './ai/ai.module';
import { IntelligenceModule } from './intelligence/intelligence.module';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 240 }]),
    PrismaModule,
    RealtimeModule,
    QueueModule,
    StorageModule,
    AuthModule,
    OrganizationsModule,
    DashboardModule,
    LeadsModule,
    CustomersModule,
    SalesModule,
    TasksModule,
    CalendarModule,
    MarketingModule,
    SupportModule,
    FinanceModule,
    DocumentsModule,
    CommunicationsModule,
    InventoryModule,
    ReportsModule,
    NotificationsModule,
    WorkflowsModule,
    IntegrationsModule,
    PortalsModule,
    BillingModule,
    AdminModule,
    IndustryModule,
    AiModule,
    IntelligenceModule,
  ],
  controllers: [HealthController, PublicController],
  providers: [
    AuditService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantRbacGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
  exports: [AuditService],
})
export class AppModule {}

