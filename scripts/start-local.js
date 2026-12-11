/**
 * ZARA CRM — Unified Local Launcher
 * Starts Embedded PostgreSQL (port 5433), NestJS API (port 4000),
 * Background Worker, and Next.js Web App (port 3000).
 */
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1200);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.connect(port, host);
  });
}

async function waitForHttp(url, timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const pgPort = Number(process.env.ZARA_LOCAL_PG_PORT || 5433);
  const apiPort = Number(process.env.PORT || 4000);
  const webPort = Number(process.env.WEB_PORT || 3000);

  let pg = null;
  if (!(await checkPort('127.0.0.1', pgPort))) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres');
    const dataDir = path.join(rootDir, '.local-pg');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    const alreadyInit = fs.existsSync(path.join(dataDir, 'PG_VERSION'));
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'zara_admin',
      password: 'zara_dev_password',
      port: pgPort,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
    });
    if (!alreadyInit) await pg.initialise();
    await pg.start();
    try {
      await pg.createDatabase('zara_crm');
    } catch (e) {
      if (!String(e.message || e).includes('already exists')) throw e;
    }
  }

  const env = {
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: String(apiPort),
    DATABASE_URL: process.env.DATABASE_URL || `postgresql://zara_admin:zara_dev_password@127.0.0.1:${pgPort}/zara_crm`,
    NEXT_PUBLIC_API_URL: `http://localhost:${apiPort}/api/v1`,
    NEXT_PUBLIC_WS_URL: `http://localhost:${apiPort}`,
    CORS_ORIGINS: `http://localhost:${webPort},http://127.0.0.1:${webPort}`,
  };

  const hasApiBuild = fs.existsSync(path.join(rootDir, 'apps', 'api', 'dist', 'src', 'main.js'));
  const hasWebBuild = fs.existsSync(path.join(rootDir, 'apps', 'web', '.next', 'BUILD_ID'));

  const apiProc = hasApiBuild
    ? spawn('node', ['apps/api/dist/src/main.js'], { cwd: rootDir, env, stdio: 'inherit' })
    : spawn('npm', ['run', 'dev:api'], { cwd: rootDir, env, stdio: 'inherit', shell: true });

  await waitForHttp(`http://127.0.0.1:${apiPort}/api/v1/health`);

  const workerProc = fs.existsSync(path.join(rootDir, 'apps', 'worker', 'dist', 'main.js'))
    ? spawn('node', ['apps/worker/dist/main.js'], { cwd: rootDir, env, stdio: 'inherit' })
    : spawn('npm', ['run', 'dev:worker'], { cwd: rootDir, env, stdio: 'inherit', shell: true });

  const webProc = hasWebBuild
    ? spawn('npx', ['next', 'start', '-p', String(webPort)], { cwd: path.join(rootDir, 'apps', 'web'), env, stdio: 'inherit', shell: true })
    : spawn('npm', ['run', 'dev:web'], { cwd: rootDir, env, stdio: 'inherit', shell: true });

  await waitForHttp(`http://127.0.0.1:${webPort}`);

  console.log('\n==============================================================');
  console.log('ZARA CRM Local Stack Running:');
  console.log(`  Web App:      http://localhost:${webPort}`);
  console.log(`  REST API:     http://localhost:${apiPort}/api/v1`);
  console.log(`  Swagger Docs: http://localhost:${apiPort}/api/docs`);
  console.log(`  PostgreSQL:   127.0.0.1:${pgPort} (database: zara_crm)`);
  console.log('==============================================================\n');

  const cleanup = async () => {
    for (const p of [webProc, workerProc, apiProc]) {
      if (p && p.pid) {
        if (process.platform === 'win32') {
          spawnSync('taskkill', ['/pid', String(p.pid), '/f', '/t']);
        } else {
          p.kill('SIGTERM');
        }
      }
    }
    if (pg) await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}

main().catch((err) => {
  console.error('[ZARA LOCAL] Failed to start:', err);
  process.exit(1);
});

