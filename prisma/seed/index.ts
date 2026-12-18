try {
  // Optional in container/CI where environment variables are injected directly
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('dotenv/config');
} catch {
  // Environment variables already provided by runtime
}
import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/argon2';
import {
  INDUSTRY_DNA_PACKS,
  PERMISSIONS,
  SAAS_PLANS,
  SystemRoleCode,
} from '../../packages/shared-types/src/index';

const prisma = new PrismaClient();

async function hashPassword(plain: string): Promise<string> {
  return hash(plain, {
    algorithm: 2, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

async function main() {
  console.log('[ZYRA SEED] Starting database seed...');

  // 1. Currencies
  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$', exchangeRate: 1.0 },
    { code: 'EUR', name: 'Euro', symbol: '€', exchangeRate: 0.92 },
    { code: 'GBP', name: 'British Pound', symbol: '£', exchangeRate: 0.79 },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹', exchangeRate: 84.2 },
    { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', exchangeRate: 3.67 },
    { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', exchangeRate: 1.34 },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', exchangeRate: 1.39 },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', exchangeRate: 1.53 },
  ];

  for (const c of currencies) {
    await prisma.currency.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
  }

  // 2. Permissions
  const permissionEntries = Object.values(PERMISSIONS).map((key) => {
    const [mod, action] = key.split(':');
    return {
      key,
      module: mod || 'general',
      description: `Permission to ${action || 'access'} ${mod || 'module'}`,
    };
  });

  for (const p of permissionEntries) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: p,
      create: p,
    });
  }
  const allPerms = await prisma.permission.findMany();
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  // 3. System Roles (global templates: organizationId = null)
  const allOrgPermKeys = Object.values(PERMISSIONS).filter(
    (k) => k !== PERMISSIONS.PLATFORM_ADMIN && k !== PERMISSIONS.PORTAL_CUSTOMER && k !== PERMISSIONS.PORTAL_PARTNER,
  );

  const roleDefs: Array<{
    code: SystemRoleCode;
    name: string;
    description: string;
    recordScope: string;
    permKeys: string[];
  }> = [
    {
      code: SystemRoleCode.PLATFORM_SUPER_ADMIN,
      name: 'Platform Super Admin',
      description: 'Manages platform infrastructure, SaaS plans, and system health (no implicit tenant business access).',
      recordScope: 'ALL',
      permKeys: [PERMISSIONS.PLATFORM_ADMIN],
    },
    {
      code: SystemRoleCode.ORGANIZATION_OWNER,
      name: 'Organization Owner',
      description: 'Full administrative and billing control over the organization.',
      recordScope: 'ALL',
      permKeys: allOrgPermKeys,
    },
    {
      code: SystemRoleCode.ORGANIZATION_ADMIN,
      name: 'Organization Admin',
      description: 'Full operational administration across modules and employees.',
      recordScope: 'ALL',
      permKeys: allOrgPermKeys.filter((k) => k !== PERMISSIONS.BILLING_MANAGE),
    },
    {
      code: SystemRoleCode.DEPARTMENT_MANAGER,
      name: 'Department Manager',
      description: 'Manages team records, tasks, and reports within assigned department.',
      recordScope: 'DEPARTMENT',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_EDIT,
        PERMISSIONS.LEADS_CONVERT, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.CUSTOMERS_CREATE, PERMISSIONS.CUSTOMERS_EDIT,
        PERMISSIONS.SALES_VIEW, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT, PERMISSIONS.TASKS_VIEW,
        PERMISSIONS.TASKS_MANAGE, PERMISSIONS.CALENDAR_VIEW, PERMISSIONS.CALENDAR_MANAGE, PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.EMPLOYEES_VIEW, PERMISSIONS.COMMUNICATIONS_VIEW, PERMISSIONS.COMMUNICATIONS_SEND,
        PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.INTELLIGENCE_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.SALES_MANAGER,
      name: 'Sales Manager',
      description: 'Oversees pipelines, deals, targets, and discount approvals.',
      recordScope: 'DEPARTMENT',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_EDIT,
        PERMISSIONS.LEADS_CONVERT, PERMISSIONS.LEADS_EXPORT, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.CUSTOMERS_CREATE,
        PERMISSIONS.CUSTOMERS_EDIT, PERMISSIONS.SALES_VIEW, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT,
        PERMISSIONS.DISCOUNTS_APPROVE, PERMISSIONS.TASKS_VIEW, PERMISSIONS.TASKS_MANAGE, PERMISSIONS.CALENDAR_VIEW,
        PERMISSIONS.CALENDAR_MANAGE, PERMISSIONS.REPORTS_VIEW, PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.DOCUMENTS_MANAGE,
        PERMISSIONS.COMMUNICATIONS_VIEW, PERMISSIONS.COMMUNICATIONS_SEND, PERMISSIONS.INTELLIGENCE_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.SALES_EXECUTIVE,
      name: 'Sales Executive',
      description: 'Manages assigned leads, customers, quotations, and pipeline deals.',
      recordScope: 'OWN',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_EDIT,
        PERMISSIONS.LEADS_CONVERT, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.CUSTOMERS_CREATE, PERMISSIONS.CUSTOMERS_EDIT,
        PERMISSIONS.SALES_VIEW, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT, PERMISSIONS.TASKS_VIEW,
        PERMISSIONS.TASKS_MANAGE, PERMISSIONS.CALENDAR_VIEW, PERMISSIONS.CALENDAR_MANAGE, PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.COMMUNICATIONS_VIEW, PERMISSIONS.COMMUNICATIONS_SEND, PERMISSIONS.DOCUMENTS_VIEW,
        PERMISSIONS.INTELLIGENCE_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.MARKETING_MANAGER,
      name: 'Marketing Manager',
      description: 'Runs campaigns, forms, landing pages, and lead attribution.',
      recordScope: 'ALL',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.LEADS_CREATE, PERMISSIONS.LEADS_EDIT,
        PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.MARKETING_VIEW, PERMISSIONS.MARKETING_MANAGE,
        PERMISSIONS.REPORTS_VIEW, PERMISSIONS.COMMUNICATIONS_VIEW, PERMISSIONS.COMMUNICATIONS_SEND,
        PERMISSIONS.PRIVACY_MANAGE, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.SUPPORT_EXECUTIVE,
      name: 'Support Executive',
      description: 'Handles support tickets, SLA escalations, knowledge base, and customer comms.',
      recordScope: 'ALL',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.SUPPORT_VIEW, PERMISSIONS.SUPPORT_MANAGE,
        PERMISSIONS.TASKS_VIEW, PERMISSIONS.TASKS_MANAGE, PERMISSIONS.CALENDAR_VIEW, PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.COMMUNICATIONS_VIEW, PERMISSIONS.COMMUNICATIONS_SEND, PERMISSIONS.DOCUMENTS_VIEW,
        PERMISSIONS.INTELLIGENCE_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.FINANCE_MANAGER,
      name: 'Finance Manager',
      description: 'Controls invoicing, payments, taxes, credit notes, and discount approvals.',
      recordScope: 'ALL',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.SALES_VIEW, PERMISSIONS.DISCOUNTS_APPROVE,
        PERMISSIONS.FINANCE_VIEW, PERMISSIONS.FINANCE_MANAGE, PERMISSIONS.REPORTS_VIEW, PERMISSIONS.REPORTS_EXPORT,
        PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.DOCUMENTS_MANAGE, PERMISSIONS.INTELLIGENCE_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.HR_TEAM_MANAGER,
      name: 'HR / Team Manager',
      description: 'Manages employee onboarding, departments, roles, and workload.',
      recordScope: 'ALL',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.EMPLOYEES_VIEW, PERMISSIONS.EMPLOYEES_MANAGE,
        PERMISSIONS.ROLES_MANAGE, PERMISSIONS.TASKS_VIEW, PERMISSIONS.TASKS_MANAGE, PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.AUDIT_VIEW, PERMISSIONS.INTELLIGENCE_VIEW,
      ],
    },
    {
      code: SystemRoleCode.EMPLOYEE,
      name: 'Employee',
      description: 'Standard internal team member with access to assigned tasks and records.',
      recordScope: 'OWN',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.SALES_VIEW,
        PERMISSIONS.SUPPORT_VIEW, PERMISSIONS.TASKS_VIEW, PERMISSIONS.TASKS_MANAGE, PERMISSIONS.CALENDAR_VIEW,
        PERMISSIONS.CALENDAR_MANAGE, PERMISSIONS.REPORTS_VIEW, PERMISSIONS.COMMUNICATIONS_VIEW,
        PERMISSIONS.COMMUNICATIONS_SEND, PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.AI_USE,
      ],
    },
    {
      code: SystemRoleCode.READ_ONLY_VIEWER,
      name: 'Read-Only Viewer',
      description: 'Auditing or stakeholder view with zero mutation capabilities.',
      recordScope: 'ALL',
      permKeys: [
        PERMISSIONS.DASHBOARD_VIEW, PERMISSIONS.LEADS_VIEW, PERMISSIONS.CUSTOMERS_VIEW, PERMISSIONS.SALES_VIEW,
        PERMISSIONS.MARKETING_VIEW, PERMISSIONS.SUPPORT_VIEW, PERMISSIONS.TASKS_VIEW, PERMISSIONS.CALENDAR_VIEW,
        PERMISSIONS.FINANCE_VIEW, PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.REPORTS_VIEW,
        PERMISSIONS.INTELLIGENCE_VIEW,
      ],
    },
    {
      code: SystemRoleCode.EXTERNAL_CUSTOMER,
      name: 'External Customer',
      description: 'Customer portal user with strict access to own quotes, invoices, tickets, and documents.',
      recordScope: 'OWN',
      permKeys: [PERMISSIONS.PORTAL_CUSTOMER],
    },
    {
      code: SystemRoleCode.PARTNER_VENDOR,
      name: 'Partner / Vendor',
      description: 'External vendor/partner user restricted to assigned orders and shared documents.',
      recordScope: 'OWN',
      permKeys: [PERMISSIONS.PORTAL_PARTNER],
    },
  ];

  const systemRolesByCode = new Map<string, string>();
  for (const r of roleDefs) {
    let role = await prisma.role.findFirst({
      where: { organizationId: null, code: r.code },
    });
    if (!role) {
      role = await prisma.role.create({
        data: {
          organizationId: null,
          code: r.code,
          name: r.name,
          description: r.description,
          isSystem: true,
          recordScope: r.recordScope,
        },
      });
    }
    systemRolesByCode.set(r.code, role.id);

    for (const pk of r.permKeys) {
      const permissionId = permByKey.get(pk);
      if (permissionId) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId } },
          update: {},
          create: { roleId: role.id, permissionId },
        });
      }
    }
  }

  // 4. SaaS Subscription Plans
  const planPricing = {
    STARTER: { monthly: 2900, annual: 29000 },
    GROWTH: { monthly: 7900, annual: 79000 },
    PROFESSIONAL: { monthly: 14900, annual: 149000 },
    ENTERPRISE: { monthly: 34900, annual: 349000 },
  };
  const planIds = new Map<string, string>();
  for (const p of SAAS_PLANS) {
    const price = planPricing[p.code];
    const plan = await prisma.subscriptionPlan.upsert({
      where: { code: p.code },
      update: {
        name: p.name,
        description: p.description,
        monthlyPriceCents: price.monthly,
        annualPriceCents: price.annual,
        maxUsers: p.maxUsers,
        maxLeads: p.maxLeads,
        maxAiTokensMonthly: p.maxAiTokensMonthly,
      },
      create: {
        code: p.code,
        name: p.name,
        description: p.description,
        monthlyPriceCents: price.monthly,
        annualPriceCents: price.annual,
        maxUsers: p.maxUsers,
        maxLeads: p.maxLeads,
        maxAiTokensMonthly: p.maxAiTokensMonthly,
      },
    });
    planIds.set(p.code, plan.id);
    for (const fk of p.features) {
      await prisma.subscriptionFeature.upsert({
        where: { planId_featureKey: { planId: plan.id, featureKey: fk } },
        update: { enabled: true },
        create: { planId: plan.id, featureKey: fk, enabled: true },
      });
    }
  }

  // 5. Industry Categories & Templates
  for (const pack of INDUSTRY_DNA_PACKS) {
    const category = await prisma.industryCategory.upsert({
      where: { code: pack.code },
      update: { name: pack.name, description: pack.description },
      create: { code: pack.code, name: pack.name, description: pack.description },
    });
    await prisma.industryTemplate.upsert({
      where: { code: pack.code },
      update: { name: pack.name, categoryId: category.id, configJson: pack as unknown as object },
      create: { code: pack.code, name: pack.name, categoryId: category.id, configJson: pack as unknown as object },
    });
  }

  // 6. Platform Feature Flags
  const defaultFlags = [
    { key: 'zyra_ai_enabled', description: 'Enable Zyra AI Intelligence across eligible plans', enabled: true },
    { key: 'signature_intelligence_enabled', description: 'Enable Zyra 13 signature differentiating features', enabled: true },
    { key: 'sandbox_billing_mode', description: 'Use sandbox subscription billing mode when payment keys are omitted', enabled: true },
    { key: 'self_service_onboarding', description: 'Allow new companies to register and create workspaces', enabled: true },
  ];
  for (const flag of defaultFlags) {
    await prisma.platformFeatureFlag.upsert({
      where: { key: flag.key },
      update: flag,
      create: flag,
    });
  }

  // 7. Seeded Evaluation Users & Two Isolated Multi-Tenant Organizations
  const adminPasswordHash = await hashPassword('ZyraAdmin!2026');
  const demoPasswordHash = await hashPassword('ZyraDemo!2026');

  await prisma.user.upsert({
    where: { email: 'superadmin@zyracrm.io' },
    update: { isPlatformAdmin: true, emailVerified: true, passwordHash: adminPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'superadmin@zyracrm.io',
      fullName: 'Zyra Platform Admin',
      passwordHash: adminPasswordHash,
      emailVerified: true,
      isPlatformAdmin: true,
      profile: { create: { jobTitle: 'Platform Administrator', timezone: 'UTC' } },
    },
  });

  const ownerApex = await prisma.user.upsert({
    where: { email: 'owner@apexcloud.io' },
    update: { emailVerified: true, passwordHash: demoPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'owner@apexcloud.io',
      fullName: 'Elena Vance',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      profile: { create: { jobTitle: 'Chief Executive Officer', timezone: 'America/New_York' } },
    },
  });

  const alexUser = await prisma.user.upsert({
    where: { email: 'alex@apexcloud.io' },
    update: { emailVerified: true, passwordHash: demoPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'alex@apexcloud.io',
      fullName: 'Alex Mercer',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      profile: { create: { jobTitle: 'Senior Account Executive', timezone: 'America/New_York' } },
    },
  });

  const customerPortalUser = await prisma.user.upsert({
    where: { email: 'client@northstar.io' },
    update: { emailVerified: true, passwordHash: demoPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'client@northstar.io',
      fullName: 'Marcus Sterling',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      profile: { create: { jobTitle: 'VP Engineering, Northstar Health' } },
    },
  });

  const partnerPortalUser = await prisma.user.upsert({
    where: { email: 'vendor@cloudops.io' },
    update: { emailVerified: true, passwordHash: demoPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'vendor@cloudops.io',
      fullName: 'Priya Nair',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      profile: { create: { jobTitle: 'Fulfilment Partner, CloudOps Supply' } },
    },
  });

  const ownerHorizon = await prisma.user.upsert({
    where: { email: 'owner@horizonbuilders.in' },
    update: { emailVerified: true, passwordHash: demoPasswordHash, status: 'ACTIVE' },
    create: {
      email: 'owner@horizonbuilders.in',
      fullName: 'Rohan Sharma',
      passwordHash: demoPasswordHash,
      emailVerified: true,
      profile: { create: { jobTitle: 'Managing Director', timezone: 'Asia/Kolkata' } },
    },
  });

  // Provision Org 1: Apex Cloud Systems (IT_SOFTWARE)
  let apex = await prisma.organization.findUnique({ where: { slug: 'apex-cloud-systems' } });
  if (!apex) {
    const itPack = INDUSTRY_DNA_PACKS.find((p) => p.code === 'IT_SOFTWARE')!;
    apex = await prisma.organization.create({
      data: {
        name: 'Apex Cloud Systems',
        slug: 'apex-cloud-systems',
        industryCode: 'IT_SOFTWARE',
        companySize: '51-200',
        country: 'United States',
        timezone: 'America/New_York',
        currencyCode: 'USD',
        onboardingCompleted: true,
        settings: {
          create: {
            terminologyJson: itPack.terminology,
            enabledModulesJson: itPack.enabledModules,
            gstEnabled: false,
          },
        },
      },
    });

    const hqBranch = await prisma.organizationBranch.create({
      data: {
        organizationId: apex.id,
        name: 'New York HQ',
        code: 'NYC-HQ',
        city: 'New York',
        country: 'US',
        isHeadquarters: true,
      },
    });
    const emeaBranch = await prisma.organizationBranch.create({
      data: {
        organizationId: apex.id,
        name: 'London Hub',
        code: 'LDN-HUB',
        city: 'London',
        country: 'UK',
      },
    });

    const salesDept = await prisma.department.create({
      data: { organizationId: apex.id, name: 'Enterprise Sales', code: 'SALES', managerUserId: ownerApex.id },
    });
    const supportDept = await prisma.department.create({
      data: { organizationId: apex.id, name: 'Customer Success', code: 'SUPPORT', managerUserId: ownerApex.id },
    });

    // Memberships + Role Assignments
    const ownerMem = await prisma.organizationMembership.create({
      data: { organizationId: apex.id, userId: ownerApex.id, branchId: hqBranch.id, departmentId: salesDept.id, employeeCode: 'EMP-001' },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: ownerMem.id, roleId: systemRolesByCode.get(SystemRoleCode.ORGANIZATION_OWNER)! },
    });

    const alexMem = await prisma.organizationMembership.create({
      data: { organizationId: apex.id, userId: alexUser.id, branchId: hqBranch.id, departmentId: salesDept.id, employeeCode: 'EMP-002' },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: alexMem.id, roleId: systemRolesByCode.get(SystemRoleCode.SALES_MANAGER)! },
    });

    const clientMem = await prisma.organizationMembership.create({
      data: { organizationId: apex.id, userId: customerPortalUser.id, branchId: hqBranch.id },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: clientMem.id, roleId: systemRolesByCode.get(SystemRoleCode.EXTERNAL_CUSTOMER)! },
    });

    const partnerMem = await prisma.organizationMembership.create({
      data: { organizationId: apex.id, userId: partnerPortalUser.id, branchId: emeaBranch.id },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: partnerMem.id, roleId: systemRolesByCode.get(SystemRoleCode.PARTNER_VENDOR)! },
    });

    // Subscription (Professional)
    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 86400_000);
    await prisma.subscription.create({
      data: {
        organizationId: apex.id,
        planId: planIds.get('PROFESSIONAL')!,
        status: 'ACTIVE',
        billingCycle: 'MONTHLY',
        currentPeriodStart: now,
        currentPeriodEnd: nextMonth,
        sandboxMode: true,
      },
    });

    // Pipeline & Stages
    const pipeline = await prisma.pipeline.create({
      data: { organizationId: apex.id, name: 'SaaS Revenue Pipeline', isDefault: true },
    });
    const createdStages = [];
    for (let i = 0; i < itPack.pipelineStages.length; i++) {
      const s = itPack.pipelineStages[i];
      createdStages.push(
        await prisma.pipelineStage.create({
          data: {
            organizationId: apex.id,
            pipelineId: pipeline.id,
            name: s.name,
            probability: s.probability,
            sortOrder: i,
            color: s.color,
            isWon: s.probability === 100,
          },
        }),
      );
    }

    // Lead sources & statuses
    const webSource = await prisma.leadSource.create({ data: { organizationId: apex.id, name: 'Website Inbound', channel: 'WEB' } });
    const refSource = await prisma.leadSource.create({ data: { organizationId: apex.id, name: 'Partner Referral', channel: 'REFERRAL' } });
    for (const [idx, code] of ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONVERTED', 'LOST'].entries()) {
      await prisma.leadStatus.create({
        data: { organizationId: apex.id, code, label: code.charAt(0) + code.slice(1).toLowerCase(), sortOrder: idx },
      });
    }

    // Products & Warehouse Inventory
    const wh = await prisma.warehouse.create({ data: { organizationId: apex.id, name: 'US East Fulfillment', code: 'US-EAST', isDefault: true } });
    const prod = await prisma.product.create({
      data: { organizationId: apex.id, sku: 'ZYRA-ENT-SEAT', name: 'Enterprise Platform License (Annual)', category: 'Software', unitPrice: 1200, currencyCode: 'USD' },
    });
    const invProd = await prisma.inventoryProduct.create({
      data: { organizationId: apex.id, warehouseId: wh.id, sku: 'HW-SEC-KEY', name: 'Hardware MFA Security Key', category: 'Hardware', unitPrice: 45, costPrice: 22, stockQuantity: 120, reorderLevel: 25 },
    });
    const supplier = await prisma.supplier.create({
      data: { organizationId: apex.id, name: 'CloudOps Supply Partner', email: 'vendor@cloudops.io', partnerUserId: partnerPortalUser.id },
    });

    // Customers (with portal link on Northstar!)
    const cust1 = await prisma.customer.create({
      data: {
        organizationId: apex.id,
        type: 'BUSINESS',
        name: 'Northstar Health Systems',
        email: 'client@northstar.io',
        phone: '+1-212-555-0148',
        industry: 'Healthcare',
        segment: 'Enterprise',
        lifetimeValue: 48500,
        healthStatus: 'HEALTHY',
        healthScore: 88,
        effortScore: 18,
        portalUserId: customerPortalUser.id,
        ownerUserId: alexUser.id,
        departmentId: salesDept.id,
        branchId: hqBranch.id,
      },
    });
    await prisma.contact.create({
      data: { organizationId: apex.id, customerId: cust1.id, firstName: 'Marcus', lastName: 'Sterling', email: 'client@northstar.io', designation: 'VP Engineering', isPrimary: true },
    });

    const cust2 = await prisma.customer.create({
      data: {
        organizationId: apex.id,
        type: 'BUSINESS',
        name: 'Vanguard FinTech Corp',
        email: 'ops@vanguardfintech.example',
        phone: '+1-415-555-0192',
        industry: 'Finance & Consulting',
        segment: 'Mid-Market',
        lifetimeValue: 18400,
        healthStatus: 'AT_RISK',
        healthScore: 46,
        effortScore: 72,
        ownerUserId: ownerApex.id,
        departmentId: supportDept.id,
        branchId: hqBranch.id,
      },
    });

    // Leads (including one stale 9-day lead for Friction Radar / Zyra AI queries!)
    const nineDaysAgo = new Date(now.getTime() - 9 * 86400_000);
    await prisma.lead.create({
      data: {
        organizationId: apex.id,
        sourceId: webSource.id,
        statusCode: 'NEW',
        firstName: 'Sophia',
        lastName: 'Laurent',
        email: 'sophia@lumina-ai.example',
        companyName: 'Lumina Robotics',
        jobTitle: 'Head of Revenue Ops',
        estimatedValue: 32000,
        assignedToUserId: alexUser.id,
        departmentId: salesDept.id,
        branchId: hqBranch.id,
        createdAt: nineDaysAgo,
        lastContactedAt: null,
        notes: 'Requested enterprise security whitepaper.',
      },
    });
    await prisma.lead.create({
      data: {
        organizationId: apex.id,
        sourceId: refSource.id,
        statusCode: 'QUALIFIED',
        firstName: 'Daniel',
        lastName: 'Kowalski',
        email: 'daniel@novapay.example',
        companyName: 'NovaPay Global',
        jobTitle: 'COO',
        estimatedValue: 54000,
        assignedToUserId: alexUser.id,
        departmentId: salesDept.id,
        branchId: hqBranch.id,
        lastContactedAt: now,
      },
    });

    // Opportunities
    const opp1 = await prisma.opportunity.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        pipelineId: pipeline.id,
        stageId: createdStages[3].id, // Contract Negotiation
        title: 'Northstar 2027 Multi-Clinic Expansion',
        value: 64000,
        probability: 85,
        status: 'OPEN',
        assignedToUserId: alexUser.id,
        departmentId: salesDept.id,
        branchId: hqBranch.id,
        expectedCloseDate: new Date(now.getTime() + 18 * 86400_000),
      },
    });
    await prisma.opportunity.create({
      data: {
        organizationId: apex.id,
        customerId: cust2.id,
        pipelineId: pipeline.id,
        stageId: createdStages[1].id,
        title: 'Vanguard Compliance Module Upgrade',
        value: 28000,
        probability: 35,
        status: 'OPEN',
        assignedToUserId: ownerApex.id,
        departmentId: salesDept.id,
        branchId: hqBranch.id,
        stageEnteredAt: new Date(now.getTime() - 21 * 86400_000),
      },
    });

    // Quotation & Invoices & Payments
    const quote = await prisma.quotation.create({
      data: {
        organizationId: apex.id,
        quotationNumber: 'QT-2026-001',
        customerId: cust1.id,
        opportunityId: opp1.id,
        status: 'SENT',
        subtotal: 24000,
        taxAmount: 0,
        totalAmount: 24000,
        validUntil: new Date(now.getTime() + 20 * 86400_000),
        items: {
          create: [{ productId: prod.id, name: 'Enterprise Platform License (20 Seats)', quantity: 20, unitPrice: 1200, lineTotal: 24000 }],
        },
      },
    });

    const paidInv = await prisma.invoice.create({
      data: {
        organizationId: apex.id,
        invoiceNumber: 'INV-2026-1001',
        customerId: cust1.id,
        quotationId: quote.id,
        currencyCode: 'USD',
        status: 'PAID',
        dueDate: now,
        subtotal: 24000,
        totalAmount: 24000,
        paidAmount: 24000,
        balanceDue: 0,
        items: { create: [{ name: 'Annual Enterprise Subscription', quantity: 20, unitPrice: 1200, lineTotal: 24000 }] },
      },
    });

    const pay = await prisma.payment.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        paymentNumber: 'PAY-2026-1001',
        amount: 24000,
        method: 'BANK_TRANSFER',
        reference: 'WIRE-99412',
        allocations: { create: [{ invoiceId: paidInv.id, amount: 24000 }] },
        transactions: { create: [{ organizationId: apex.id, entryType: 'CREDIT', amount: 24000, gateway: 'MANUAL', immutableHash: 'seed-hash-1001' }] },
      },
    });
    void pay;

    // Overdue Invoice on Cust2 (feeds Revenue Leakage + Friction Radar!)
    await prisma.invoice.create({
      data: {
        organizationId: apex.id,
        invoiceNumber: 'INV-2026-1002',
        customerId: cust2.id,
        currencyCode: 'USD',
        status: 'OVERDUE',
        issueDate: new Date(now.getTime() - 42 * 86400_000),
        dueDate: new Date(now.getTime() - 12 * 86400_000),
        subtotal: 9200,
        totalAmount: 9200,
        paidAmount: 0,
        balanceDue: 9200,
        items: { create: [{ name: 'Q4 Managed Advisory Retainer', quantity: 1, unitPrice: 9200, lineTotal: 9200 }] },
      },
    });

    // Sales Order for Partner Portal
    await prisma.salesOrder.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        orderNumber: 'SO-2026-501',
        status: 'CONFIRMED',
        totalAmount: 2250,
        partnerUserId: partnerPortalUser.id,
        items: { create: [{ inventoryProductId: invProd.id, quantity: 50, unitPrice: 45 }] },
      },
    });
    void supplier;

    // Support Tickets & SLA
    const sla = await prisma.slaPolicy.create({
      data: { organizationId: apex.id, name: 'Enterprise 24h SLA', firstResponseHours: 2, resolutionHours: 24 },
    });
    await prisma.supportTicket.create({
      data: {
        organizationId: apex.id,
        ticketNumber: 'TKT-1042',
        customerId: cust2.id,
        slaPolicyId: sla.id,
        categoryName: 'Billing & SSO',
        priorityLevel: 'HIGH',
        status: 'ESCALATED',
        subject: 'SAML SSO Assertion Timeout During Peak Hours',
        description: 'Users experiencing intermittent timeouts when logging in via Okta.',
        assignedToUserId: ownerApex.id,
        reopenedCount: 2,
        departmentHops: 3,
        slaDueAt: new Date(now.getTime() + 6 * 3600_000),
      },
    });

    // Tasks (one overdue, one completed unbilled!)
    await prisma.task.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        departmentId: salesDept.id,
        title: 'Prepare SOC2 Type II Evidence Package for Northstar',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        dueDate: new Date(now.getTime() + 2 * 86400_000),
        assignedToUserId: alexUser.id,
        createdByUserId: ownerApex.id,
      },
    });
    await prisma.task.create({
      data: {
        organizationId: apex.id,
        customerId: cust2.id,
        departmentId: supportDept.id,
        title: 'Custom SAML Migration Consulting Hours',
        priority: 'MEDIUM',
        status: 'DONE',
        completedAt: new Date(now.getTime() - 4 * 86400_000),
        isBilled: false,
        billableAmount: 1850,
        assignedToUserId: ownerApex.id,
        createdByUserId: ownerApex.id,
      },
    });

    // Signature Feature Data: Commitments, Decision Journal, Trust Consents, Industry Modules
    await prisma.customerCommitment.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        responsibleUserId: alexUser.id,
        title: 'Deliver signed security addendum before board review',
        type: 'DELIVERY',
        priority: 'HIGH',
        status: 'ACTIVE',
        source: 'Executive Call',
        dueDate: new Date(now.getTime() + 3 * 86400_000),
      },
    });
    await prisma.customerCommitment.create({
      data: {
        organizationId: apex.id,
        customerId: cust2.id,
        responsibleUserId: ownerApex.id,
        title: 'Send post-mortem RCA report for SSO incident',
        type: 'ISSUE_RESOLUTION',
        priority: 'CRITICAL',
        status: 'OVERDUE',
        source: 'Escalation Ticket TKT-1042',
        dueDate: new Date(now.getTime() - 1 * 86400_000),
        escalationLevel: 1,
      },
    });

    await prisma.decisionJournalEntry.create({
      data: {
        organizationId: apex.id,
        decisionMakerId: ownerApex.id,
        title: 'Shift Mid-Market Onboarding from Self-Serve to Guided Concierge',
        businessContext: '30-day activation dropped by 8% for teams over 20 seats.',
        problem: 'Complex SSO & pipeline setup caused drop-off in week 1.',
        alternatives: ['In-app video walkthroughs only', 'Dedicated 45-min implementation call'],
        expectedOutcome: 'Increase 30-day retention above 92% and reduce early support tickets by 35%.',
        tags: ['Onboarding', 'Retention', 'Customer Success'],
      },
    });

    await prisma.customerConsent.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        purpose: 'DATA_PROCESSING',
        granted: true,
        source: 'Master Services Agreement',
        jurisdiction: 'US-CCPA / GDPR',
      },
    });

    for (const mod of itPack.enabledModules) {
      await prisma.industryModuleConfig.create({
        data: { organizationId: apex.id, moduleKey: mod, displayName: mod.toUpperCase(), isEnabled: true },
      });
    }

    // Active Workflow
    await prisma.workflow.create({
      data: {
        organizationId: apex.id,
        name: itPack.defaultWorkflowName,
        description: 'Automatically creates a follow-up task when a high-value lead enters.',
        isActive: true,
        triggerType: 'RECORD_CREATED',
        entityType: 'LEAD',
        conditionLogic: 'AND',
        conditions: { create: [{ field: 'estimatedValue', operator: 'GREATER_THAN', value: '10000' }] },
        actions: { create: [{ sortOrder: 0, actionType: 'CREATE_TASK', configJson: { title: 'Qualify Enterprise Inbound Lead', priority: 'HIGH' } }] },
      },
    });

    // Document + Contract
    await prisma.contract.create({
      data: {
        organizationId: apex.id,
        customerId: cust2.id,
        title: 'Vanguard Annual Platform MSA',
        contractNumber: 'CTR-2026-089',
        status: 'ACTIVE',
        value: 18400,
        startDate: new Date(now.getTime() - 340 * 86400_000),
        endDate: new Date(now.getTime() + 14 * 86400_000), // Expiring in 14 days!
        autoRenew: false,
      },
    });

    // Appointment
    await prisma.appointment.create({
      data: {
        organizationId: apex.id,
        customerId: cust1.id,
        assignedToUserId: alexUser.id,
        title: 'Northstar QBR & Expansion Sign-Off',
        location: 'Google Meet / NYC Boardroom',
        startTime: new Date(now.getTime() + 2 * 86400_000),
        endTime: new Date(now.getTime() + 2 * 86400_000 + 3600_000),
      },
    });
  }

  // Provision Org 2: Horizon Builders Ltd (CONSTRUCTION, INR + GST)
  let horizon = await prisma.organization.findUnique({ where: { slug: 'horizon-builders' } });
  if (!horizon) {
    const constPack = INDUSTRY_DNA_PACKS.find((p) => p.code === 'CONSTRUCTION')!;
    horizon = await prisma.organization.create({
      data: {
        name: 'Horizon Builders Ltd',
        slug: 'horizon-builders',
        industryCode: 'CONSTRUCTION',
        companySize: '201-1000',
        country: 'India',
        timezone: 'Asia/Kolkata',
        currencyCode: 'INR',
        onboardingCompleted: true,
        settings: {
          create: {
            terminologyJson: constPack.terminology,
            enabledModulesJson: constPack.enabledModules,
            gstEnabled: true,
            taxRegistrationNo: '27AABCU9603R1ZM',
          },
        },
      },
    });

    const mumbaiBranch = await prisma.organizationBranch.create({
      data: { organizationId: horizon.id, name: 'Mumbai Western HQ', code: 'BOM-HQ', city: 'Mumbai', country: 'IN', isHeadquarters: true },
    });
    const projectsDept = await prisma.department.create({
      data: { organizationId: horizon.id, name: 'Commercial Projects', code: 'PROJ', managerUserId: ownerHorizon.id },
    });

    const hOwnerMem = await prisma.organizationMembership.create({
      data: { organizationId: horizon.id, userId: ownerHorizon.id, branchId: mumbaiBranch.id, departmentId: projectsDept.id, employeeCode: 'HB-001' },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: hOwnerMem.id, roleId: systemRolesByCode.get(SystemRoleCode.ORGANIZATION_OWNER)! },
    });

    // Multi-org user: Alex is also Sales Manager at Horizon Builders!
    const hAlexMem = await prisma.organizationMembership.create({
      data: { organizationId: horizon.id, userId: alexUser.id, branchId: mumbaiBranch.id, departmentId: projectsDept.id, employeeCode: 'HB-014' },
    });
    await prisma.userRoleAssignment.create({
      data: { membershipId: hAlexMem.id, roleId: systemRolesByCode.get(SystemRoleCode.SALES_MANAGER)! },
    });

    await prisma.subscription.create({
      data: {
        organizationId: horizon.id,
        planId: planIds.get('ENTERPRISE')!,
        status: 'ACTIVE',
        billingCycle: 'ANNUAL',
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 365 * 86400_000),
        sandboxMode: true,
      },
    });

    await prisma.taxConfiguration.create({
      data: {
        organizationId: horizon.id,
        name: 'India GST 18% (Intra-State)',
        taxType: 'GST_INTRA',
        ratePercent: 18,
        cgstPercent: 9,
        sgstPercent: 9,
        igstPercent: 0,
        isDefault: true,
      },
    });

    const hPipeline = await prisma.pipeline.create({
      data: { organizationId: horizon.id, name: 'Construction Tender Pipeline', isDefault: true },
    });
    const hStages: Array<{ id: string }> = [];
    for (let i = 0; i < constPack.pipelineStages.length; i++) {
      const s = constPack.pipelineStages[i];
      const st = await prisma.pipelineStage.create({
        data: {
          organizationId: horizon.id,
          pipelineId: hPipeline.id,
          name: s.name,
          probability: s.probability,
          sortOrder: i,
          color: s.color,
          isWon: s.probability >= 90,
        },
      });
      hStages.push(st);
    }

    const hCust = await prisma.customer.create({
      data: {
        organizationId: horizon.id,
        type: 'BUSINESS',
        name: 'Skyline Metro Infrastructure Pvt Ltd',
        email: 'procurement@skylinemetro.example',
        industry: 'Infrastructure',
        lifetimeValue: 4500000,
        ownerUserId: ownerHorizon.id,
        departmentId: projectsDept.id,
        branchId: mumbaiBranch.id,
      },
    });

    await prisma.lead.create({
      data: {
        organizationId: horizon.id,
        statusCode: 'PROPOSAL',
        firstName: 'Vikram',
        lastName: 'Desai',
        email: 'vikram@westernports.example',
        companyName: 'Western Ports Authority',
        estimatedValue: 12500000,
        assignedToUserId: ownerHorizon.id,
      },
    });

    const hNow = new Date();
    if (hStages.length > 0) {
      await prisma.opportunity.create({
        data: {
          organizationId: horizon.id,
          customerId: hCust.id,
          pipelineId: hPipeline.id,
          stageId: hStages[Math.min(2, hStages.length - 1)].id,
          title: 'Skyline Elevated Station Civil Package II',
          value: 8500000,
          probability: 60,
          status: 'OPEN',
          assignedToUserId: alexUser.id,
          departmentId: projectsDept.id,
          branchId: mumbaiBranch.id,
          expectedCloseDate: new Date(hNow.getTime() + 28 * 86400_000),
        },
      });
    }

    await prisma.task.create({
      data: {
        organizationId: horizon.id,
        customerId: hCust.id,
        departmentId: projectsDept.id,
        title: 'Submit Structural BOQ & Concrete Test Certificates',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        dueDate: new Date(hNow.getTime() + 4 * 86400_000),
        assignedToUserId: alexUser.id,
        createdByUserId: ownerHorizon.id,
      },
    });

    await prisma.supportTicket.create({
      data: {
        organizationId: horizon.id,
        ticketNumber: 'HB-TKT-201',
        customerId: hCust.id,
        categoryName: 'Site Inspection',
        priorityLevel: 'HIGH',
        status: 'OPEN',
        subject: 'crane access clearance for night shift pour',
        description: 'Need municipal gate pass and safety sign-off before Friday site pour.',
        assignedToUserId: ownerHorizon.id,
        slaDueAt: new Date(hNow.getTime() + 18 * 3600_000),
      },
    });

    await prisma.campaign.create({
      data: {
        organizationId: horizon.id,
        name: 'Q2 Infrastructure EPC Contractor Briefing',
        channel: 'EMAIL',
        status: 'ACTIVE',
        budget: 150000,
        actualSpend: 62000,
        attributedRev: 2400000,
        subject: 'Horizon Builders Turnkey Structural Execution Capability Deck',
        content: 'Share our ISO-certified metro & commercial structural engineering portfolio.',
      },
    });

    await prisma.customerCommitment.create({
      data: {
        organizationId: horizon.id,
        customerId: hCust.id,
        responsibleUserId: ownerHorizon.id,
        title: 'Deliver rebar batch test QA sign-off for Pier 14',
        type: 'DELIVERY',
        priority: 'HIGH',
        status: 'ACTIVE',
        source: 'Weekly Site Sync',
        dueDate: new Date(hNow.getTime() + 2 * 86400_000),
      },
    });

    await prisma.conversation.create({
      data: {
        organizationId: horizon.id,
        customerId: hCust.id,
        channelType: 'EMAIL',
        subject: 'BOQ Clarification · Pier 14 Foundation Package',
        status: 'OPEN',
        assignedToUserId: ownerHorizon.id,
        participants: {
          create: [{ externalHandle: 'procurement@skylinemetro.example', role: 'CUSTOMER' }],
        },
        messages: {
          create: [
            {
              organizationId: horizon.id,
              senderType: 'CUSTOMER',
              body: 'Please share updated GST invoice schedule alongside revised steel reinforcement BOQ.',
              deliveryStatus: 'DELIVERED',
            },
          ],
        },
      },
    });

    await prisma.invoice.create({
      data: {
        organizationId: horizon.id,
        invoiceNumber: 'HB-INV-2026-01',
        customerId: hCust.id,
        currencyCode: 'INR',
        status: 'SENT',
        dueDate: new Date(Date.now() + 15 * 86400_000),
        subtotal: 1000000,
        taxType: 'GST_INTRA',
        taxRatePercent: 18,
        taxAmount: 180000,
        taxBreakdown: { cgst: 90000, sgst: 90000, igst: 0 },
        totalAmount: 1180000,
        balanceDue: 1180000,
        items: { create: [{ name: 'Foundation Civil Works Phase 1', quantity: 1, unitPrice: 1000000, lineTotal: 1000000 }] },
      },
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ensureRichDemoData } = require('./rich-demo-data');
  await ensureRichDemoData(prisma);

  console.log('[ZYRA SEED] Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error('[ZYRA SEED] Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

