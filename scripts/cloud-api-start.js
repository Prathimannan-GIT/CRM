/**
 * Cloud / Docker API entrypoint:
 * 1. Syncs Prisma schema to PostgreSQL
 * 2. Applies RLS policies idempotently
 * 3. Seeds baseline system roles, plans, industry packs & demo workspaces if DB is empty
 * 4. Starts the compiled NestJS API server
 */
const { execSync, spawn } = require('child_process');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

async function bootstrapCloudApi() {
  const rootDir = path.resolve(__dirname, '..');
  console.log('[ZYRA CLOUD] Syncing Prisma schema to database...');
  execSync('npx prisma db push --schema=prisma/schema.prisma --skip-generate', {
    cwd: rootDir,
    stdio: 'inherit',
  });

  console.log('[ZYRA CLOUD] Applying Row-Level Security policies...');
  try {
    execSync('npx prisma db execute --file=prisma/migrations/rls-policies.sql --schema=prisma/schema.prisma', {
      cwd: rootDir,
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn('[ZYRA CLOUD] Non-fatal RLS notice:', err.message || err);
  }

  const prisma = new PrismaClient();
  try {
    const planCount = await prisma.subscriptionPlan.count();
    if (planCount === 0) {
      console.log('[ZYRA CLOUD] Empty database detected — running initial seed...');
      execSync('npx tsx prisma/seed/index.ts', { cwd: rootDir, stdio: 'inherit' });
    } else {
      console.log(`[ZYRA CLOUD] Database already initialized (${planCount} plans). Syncing baseline RBAC permissions & demo volume...`);
      await syncBaselinePermissions(prisma);
      await ensureHorizonDemoSample(prisma);
      try {
        const { ensureRichDemoData } = require('../prisma/seed/rich-demo-data');
        await ensureRichDemoData(prisma);
      } catch (demoErr) {
        console.warn('[ZYRA CLOUD] Rich demo backfill notice:', demoErr.message || demoErr);
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log('[ZYRA CLOUD] Starting NestJS API server...');
  const api = spawn('node', ['apps/api/dist/src/main.js'], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  api.on('exit', (code) => process.exit(code ?? 0));
}

async function ensureHorizonDemoSample(prisma) {
  try {
    const horizon = await prisma.organization.findUnique({ where: { slug: 'horizon-builders' } });
    if (!horizon) return;
    const oppCount = await prisma.opportunity.count({ where: { organizationId: horizon.id } });
    if (oppCount > 0) return;

    const [pipeline, cust, branch, dept, owner, alex] = await Promise.all([
      prisma.pipeline.findFirst({ where: { organizationId: horizon.id }, include: { stages: { orderBy: { sortOrder: 'asc' } } } }),
      prisma.customer.findFirst({ where: { organizationId: horizon.id } }),
      prisma.organizationBranch.findFirst({ where: { organizationId: horizon.id } }),
      prisma.department.findFirst({ where: { organizationId: horizon.id } }),
      prisma.user.findUnique({ where: { email: 'owner@horizonbuilders.in' } }),
      prisma.user.findUnique({ where: { email: 'alex@apexcloud.io' } }),
    ]);
    if (!cust || !owner) return;

    const now = new Date();
    if (pipeline && pipeline.stages.length > 0) {
      await prisma.opportunity.create({
        data: {
          organizationId: horizon.id,
          customerId: cust.id,
          pipelineId: pipeline.id,
          stageId: pipeline.stages[Math.min(2, pipeline.stages.length - 1)].id,
          title: 'Skyline Elevated Station Civil Package II',
          value: 8500000,
          probability: 60,
          status: 'OPEN',
          assignedToUserId: (alex || owner).id,
          departmentId: dept ? dept.id : null,
          branchId: branch ? branch.id : null,
          expectedCloseDate: new Date(now.getTime() + 28 * 86400_000),
        },
      });
    }
    if ((await prisma.task.count({ where: { organizationId: horizon.id } })) === 0) {
      await prisma.task.create({
        data: {
          organizationId: horizon.id,
          customerId: cust.id,
          departmentId: dept ? dept.id : null,
          title: 'Submit Structural BOQ & Concrete Test Certificates',
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          dueDate: new Date(now.getTime() + 4 * 86400_000),
          assignedToUserId: (alex || owner).id,
          createdByUserId: owner.id,
        },
      });
    }
    if ((await prisma.supportTicket.count({ where: { organizationId: horizon.id } })) === 0) {
      await prisma.supportTicket.create({
        data: {
          organizationId: horizon.id,
          ticketNumber: 'HB-TKT-201',
          customerId: cust.id,
          categoryName: 'Site Inspection',
          priorityLevel: 'HIGH',
          status: 'OPEN',
          subject: 'Crane access clearance for night shift pour',
          description: 'Need municipal gate pass and safety sign-off before Friday site pour.',
          assignedToUserId: owner.id,
          slaDueAt: new Date(now.getTime() + 18 * 3600_000),
        },
      });
    }
    if ((await prisma.campaign.count({ where: { organizationId: horizon.id } })) === 0) {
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
    }
    if ((await prisma.customerCommitment.count({ where: { organizationId: horizon.id } })) === 0) {
      await prisma.customerCommitment.create({
        data: {
          organizationId: horizon.id,
          customerId: cust.id,
          responsibleUserId: owner.id,
          title: 'Deliver rebar batch test QA sign-off for Pier 14',
          type: 'DELIVERY',
          priority: 'HIGH',
          status: 'ACTIVE',
          source: 'Weekly Site Sync',
          dueDate: new Date(now.getTime() + 2 * 86400_000),
        },
      });
    }
    if ((await prisma.conversation.count({ where: { organizationId: horizon.id } })) === 0) {
      await prisma.conversation.create({
        data: {
          organizationId: horizon.id,
          customerId: cust.id,
          channelType: 'EMAIL',
          subject: 'BOQ Clarification · Pier 14 Foundation Package',
          status: 'OPEN',
          assignedToUserId: owner.id,
          participants: { create: [{ externalHandle: 'procurement@skylinemetro.example', role: 'CUSTOMER' }] },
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
    }
  } catch (err) {
    console.warn('[ZYRA CLOUD] Horizon backfill notice:', err.message || err);
  }
}

async function syncBaselinePermissions(prisma) {
  const permKeys = ['reports:view', 'communications:view', 'communications:send'];
  for (const key of permKeys) {
    const [moduleName] = key.split(':');
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, module: moduleName, description: `Baseline permission: ${key}` },
    });
  }
  const perms = await prisma.permission.findMany({ where: { key: { in: permKeys } } });
  const roles = await prisma.role.findMany({
    where: { organizationId: null, code: { in: ['EMPLOYEE', 'SALES_EXECUTIVE', 'SUPPORT_EXECUTIVE'] } },
  });
  for (const role of roles) {
    for (const p of perms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
        update: {},
        create: { roleId: role.id, permissionId: p.id },
      });
    }
  }
}

bootstrapCloudApi().catch((err) => {
  console.error('[ZYRA CLOUD] Startup failed:', err);
  process.exit(1);
});

