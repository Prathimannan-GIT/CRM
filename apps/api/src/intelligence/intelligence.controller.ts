import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createCommitmentSchema,
  createConsentSchema,
  createDataSubjectRequestSchema,
  createDecisionSchema,
  createSimulationSchema,
} from '@zara/validation';
import { PERMISSIONS } from '@zara/shared-types';
import { z } from 'zod';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { BusinessTwinService } from './business-twin.service';
import { PromisesService } from './promises.service';
import { RadarAndLeakageService } from './radar-and-leakage.service';
import { ContinuityAndTrustService } from './continuity-and-trust.service';

@ApiTags('Zara Signature Intelligence')
@ApiBearerAuth()
@Controller()
export class IntelligenceController {
  constructor(
    private readonly twin: BusinessTwinService,
    private readonly promises: PromisesService,
    private readonly radar: RadarAndLeakageService,
    private readonly continuity: ContinuityAndTrustService,
  ) {}

  // 01 Business Twin & 05 What-If Lab
  @Get('business-twin/overview')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async twinOverview(@CurrentTenant() tenant: TenantContext) {
    const data = await this.twin.getBusinessTwinOverview(tenant);
    return { message: 'Business Twin model generated', data };
  }

  @Post('business-twin/simulations')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async createTwinSim(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createSimulationSchema)) body: z.infer<typeof createSimulationSchema>,
  ) {
    const data = await this.twin.createSimulation(tenant, { ...body, scenarioType: 'BUSINESS_TWIN' });
    return { message: 'Business Twin simulation computed', data };
  }

  @Get('simulations')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async listSims(@CurrentTenant() tenant: TenantContext) {
    const data = await this.twin.listSimulations(tenant);
    return { message: 'Simulations retrieved', data };
  }

  @Post('simulations')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async createSim(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createSimulationSchema)) body: z.infer<typeof createSimulationSchema>,
  ) {
    const data = await this.twin.createSimulation(tenant, { ...body, scenarioType: 'WHAT_IF' });
    return { message: 'What-If scenario simulation completed', data };
  }

  @Post('simulations/:id/run')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async runSim(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.twin.runSimulation(tenant, id);
    return { message: 'Simulation executed', data };
  }

  // 02 Promise Tracker
  @Get('commitments')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async listCommitments(@CurrentTenant() tenant: TenantContext, @Query('status') status?: string) {
    const data = await this.promises.list(tenant, status);
    return { message: 'Customer commitments retrieved', data };
  }

  @Post('commitments')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async createCommitment(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createCommitmentSchema)) body: z.infer<typeof createCommitmentSchema>,
  ) {
    const data = await this.promises.create(tenant, body);
    return { message: 'Commitment created', data };
  }

  @Patch('commitments/:id')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async updateCommitment(@CurrentTenant() tenant: TenantContext, @Param('id') id: string, @Body() body: Record<string, unknown>) {
    const data = await this.promises.update(tenant, id, body);
    return { message: 'Commitment updated', data };
  }

  @Post('commitments/:id/complete')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async completeCommitment(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('completionEvidence') evidence?: string,
  ) {
    const data = await this.promises.complete(tenant, id, evidence || 'Verified completed');
    return { message: 'Commitment marked complete', data };
  }

  @Post('commitments/:id/escalate')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async escalateCommitment(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body('notes') notes?: string,
  ) {
    const data = await this.promises.escalate(tenant, id, notes || 'Escalated to manager');
    return { message: 'Commitment escalated', data };
  }

  // 04 Business Friction Radar
  @Get('friction/alerts')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async listFriction(@CurrentTenant() tenant: TenantContext) {
    const data = await this.radar.listFrictionAlerts(tenant);
    return { message: 'Friction alerts retrieved', data };
  }

  @Post('friction/scan')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async scanFriction(@CurrentTenant() tenant: TenantContext) {
    const data = await this.radar.scanFriction(tenant);
    return { message: 'Operational friction scan completed', data };
  }

  @Post('friction/alerts/:id/resolve')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async resolveFriction(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { action: 'ACKNOWLEDGED' | 'DISMISSED' | 'TASK_CREATED' | 'RESOLVED'; notes?: string },
  ) {
    const data = await this.radar.resolveFrictionAlert(tenant, id, body);
    return { message: 'Friction alert updated', data };
  }

  // 03 Memory Graph, 06 Effort Meter, 07 Handovers, 11 Leakage, 12 Health Index
  @Get('intelligence/memory-graph/:customerId')
  @RequirePermissions(PERMISSIONS.CUSTOMERS_VIEW)
  async memoryGraph(@CurrentTenant() tenant: TenantContext, @Param('customerId') customerId: string) {
    const data = await this.continuity.getCustomerMemoryGraph(tenant, customerId);
    return { message: 'Customer memory graph built', data };
  }

  @Get('intelligence/effort-and-health')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async effortAndHealth(@CurrentTenant() tenant: TenantContext) {
    const data = await this.radar.getEffortAndHealthOverview(tenant);
    return { message: 'Effort and Relationship Health metrics retrieved', data };
  }

  @Get('intelligence/handovers')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async handovers(@CurrentTenant() tenant: TenantContext) {
    const data = await this.continuity.listHandovers(tenant);
    return { message: 'Knowledge handovers retrieved', data };
  }

  @Post('intelligence/handovers')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async createHandover(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { handoverType: 'CUSTOMER' | 'EMPLOYEE_DEPARTURE' | 'PROJECT'; subjectTitle: string; fromUserId?: string; toUserId?: string; customerId?: string },
  ) {
    const data = await this.continuity.generateHandover(tenant, body);
    return { message: 'Knowledge handover briefing generated', data };
  }

  @Post('intelligence/revenue-leakage/scan')
  @RequirePermissions(PERMISSIONS.FINANCE_VIEW)
  async scanLeakage(@CurrentTenant() tenant: TenantContext) {
    const data = await this.radar.scanRevenueLeakage(tenant);
    return { message: 'Revenue leakage scan completed', data };
  }

  // 09 Customer Trust Passport
  @Get('privacy/consents')
  @RequirePermissions(PERMISSIONS.PRIVACY_MANAGE)
  async consents(@CurrentTenant() tenant: TenantContext, @Query('customerId') customerId?: string) {
    const data = await this.continuity.listConsents(tenant, customerId);
    return { message: 'Customer consents retrieved', data };
  }

  @Post('privacy/consents')
  @RequirePermissions(PERMISSIONS.PRIVACY_MANAGE)
  async createConsent(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createConsentSchema)) body: z.infer<typeof createConsentSchema>,
  ) {
    const data = await this.continuity.recordConsent(tenant, body);
    return { message: 'Consent preference recorded', data };
  }

  @Get('privacy/data-requests')
  @RequirePermissions(PERMISSIONS.PRIVACY_MANAGE)
  async listDsr(@CurrentTenant() tenant: TenantContext) {
    const data = await this.continuity.listDataSubjectRequests(tenant);
    return { message: 'Privacy data requests retrieved', data };
  }

  @Post('privacy/data-requests')
  @RequirePermissions(PERMISSIONS.PRIVACY_MANAGE)
  async createDsr(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createDataSubjectRequestSchema)) body: z.infer<typeof createDataSubjectRequestSchema>,
  ) {
    const data = await this.continuity.createDataSubjectRequest(tenant, body);
    return { message: 'Data subject request logged', data };
  }

  @Post('privacy/data-requests/:id/process')
  @RequirePermissions(PERMISSIONS.PRIVACY_MANAGE)
  async processDsr(@CurrentTenant() tenant: TenantContext, @Param('id') id: string) {
    const data = await this.continuity.processDataSubjectRequest(tenant, id);
    return { message: 'Data subject request processed', data };
  }

  // 13 Decision Journal
  @Get('decisions')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_VIEW)
  async decisions(@CurrentTenant() tenant: TenantContext, @Query('search') search?: string) {
    const data = await this.continuity.listDecisions(tenant, search);
    return { message: 'Decision journal entries retrieved', data };
  }

  @Post('decisions')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async createDecision(
    @CurrentTenant() tenant: TenantContext,
    @Body(new ZodValidationPipe(createDecisionSchema)) body: z.infer<typeof createDecisionSchema>,
  ) {
    const data = await this.continuity.createDecision(tenant, body);
    return { message: 'Decision logged', data };
  }

  @Post('decisions/:id/reviews')
  @RequirePermissions(PERMISSIONS.INTELLIGENCE_MANAGE)
  async reviewDecision(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { actualOutcome: string; lessonsLearned: string; outcomeRating: number },
  ) {
    const data = await this.continuity.addDecisionReview(tenant, id, body);
    return { message: 'Decision outcome review recorded', data };
  }
}

