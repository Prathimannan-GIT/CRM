/**
 * ZYRA CRM Database Bootstrapper
 * - Connects to DATABASE_URL (or starts local UTF-8 embedded-postgres on 5433 if unreachable)
 * - Runs prisma db push
 * - Applies PostgreSQL Row-Level Security policies
 * - Runs Prisma seed
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const net = require('net');

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

async function run() {
  const rootDir = path.resolve(__dirname, '..');
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) {
    fs.copyFileSync(path.join(rootDir, '.env.example'), envPath);
    console.log('[ZYRA SETUP] Created .env from .env.example');
  }

  const port = Number(process.env.ZYRA_LOCAL_PG_PORT || 5433);
  const alreadyRunning = await checkPort('127.0.0.1', port);
  let pg = null;

  if (!alreadyRunning) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres');
    const dataDir = path.join(rootDir, '.local-pg');
    const alreadyInitialised = fs.existsSync(path.join(dataDir, 'PG_VERSION'));
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    console.log('[ZYRA SETUP] Starting local UTF-8 embedded PostgreSQL on port', port);
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'zyra_admin',
      password: 'zyra_dev_password',
      port,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
    });
    if (!alreadyInitialised) {
      await pg.initialise();
    }
    await pg.start();
    try {
      await pg.createDatabase('zyra_crm');
    } catch (e) {
      if (!String(e.message || e).includes('already exists')) throw e;
    }
  } else {
    console.log('[ZYRA SETUP] PostgreSQL already listening on port', port);
  }

  try {
    const env = {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL || `postgresql://zyra_admin:zyra_dev_password@127.0.0.1:${port}/zyra_crm`,
    };
    console.log('[ZYRA SETUP] Generating Prisma Client...');
    execSync('npx prisma generate --schema=prisma/schema.prisma', { cwd: rootDir, env, stdio: 'inherit' });
    console.log('[ZYRA SETUP] Pushing schema to PostgreSQL...');
    execSync('npx prisma db push --schema=prisma/schema.prisma --accept-data-loss', { cwd: rootDir, env, stdio: 'inherit' });
    console.log('[ZYRA SETUP] Applying PostgreSQL Row-Level Security (RLS) policies...');
    execSync('npx prisma db execute --file=prisma/migrations/rls-policies.sql --schema=prisma/schema.prisma', { cwd: rootDir, env, stdio: 'inherit' });
    console.log('[ZYRA SETUP] Seeding initial data...');
    execSync('npx tsx prisma/seed/index.ts', { cwd: rootDir, env, stdio: 'inherit' });
    console.log('[ZYRA SETUP] Database ready!');
  } finally {
    if (pg) {
      await pg.stop();
    }
  }
}

run().catch((err) => {
  console.error('[ZYRA SETUP] Failed:', err);
  process.exit(1);
});
