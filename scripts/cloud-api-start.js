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
  console.log('[ZARA CLOUD] Syncing Prisma schema to database...');
  execSync('npx prisma db push --schema=prisma/schema.prisma --skip-generate', {
    cwd: rootDir,
    stdio: 'inherit',
  });

  console.log('[ZARA CLOUD] Applying Row-Level Security policies...');
  try {
    execSync('npx prisma db execute --file=prisma/migrations/rls-policies.sql --schema=prisma/schema.prisma', {
      cwd: rootDir,
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn('[ZARA CLOUD] Non-fatal RLS notice:', err.message || err);
  }

  const prisma = new PrismaClient();
  try {
    const planCount = await prisma.subscriptionPlan.count();
    if (planCount === 0) {
      console.log('[ZARA CLOUD] Empty database detected — running initial seed...');
      execSync('npx tsx prisma/seed/index.ts', { cwd: rootDir, stdio: 'inherit' });
    } else {
      console.log(`[ZARA CLOUD] Database already initialized (${planCount} plans). Syncing baseline RBAC permissions...`);
      await syncBaselinePermissions(prisma);
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log('[ZARA CLOUD] Starting NestJS API server...');
  const api = spawn('node', ['apps/api/dist/src/main.js'], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  api.on('exit', (code) => process.exit(code ?? 0));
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
  console.error('[ZARA CLOUD] Startup failed:', err);
  process.exit(1);
});

