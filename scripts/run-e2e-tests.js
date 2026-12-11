/**
 * Orchestrates full-stack E2E & Responsive Playwright suite against live PostgreSQL + NestJS API + Next.js Web.
 */
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');

function checkPort(host, port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(1000);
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
  let pg = null;
  let apiProc = null;
  let webProc = null;

  if (!(await checkPort('127.0.0.1', pgPort))) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres');
    const dataDir = path.join(rootDir, '.local-pg');
    pg = new EmbeddedPostgres({
      databaseDir: dataDir,
      user: 'zara_admin',
      password: 'zara_dev_password',
      port: pgPort,
      persistent: true,
      initdbFlags: ['--encoding=UTF8', '--locale=C'],
    });
    if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) await pg.initialise();
    await pg.start();
  }

  let exitCode = 1;
  try {
    const env = {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '4000',
      DATABASE_URL: process.env.DATABASE_URL || `postgresql://zara_admin:zara_dev_password@127.0.0.1:${pgPort}/zara_crm`,
      NEXT_PUBLIC_API_URL: 'http://127.0.0.1:4000/api/v1',
      NEXT_PUBLIC_WS_URL: 'http://127.0.0.1:4000',
      CORS_ORIGINS: 'http://127.0.0.1:3000,http://localhost:3000',
    };

    apiProc = spawn('node', ['apps/api/dist/main.js'], { cwd: rootDir, env, stdio: 'pipe' });
    apiProc.stdout.on('data', (d) => process.stdout.write(`[API] ${d}`));
    apiProc.stderr.on('data', (d) => process.stderr.write(`[API-ERR] ${d}`));

    await waitForHttp('http://127.0.0.1:4000/api/v1/health');

    webProc = spawn('npx', ['next', 'start', '-p', '3000', '-H', '127.0.0.1'], {
      cwd: path.join(rootDir, 'apps', 'web'),
      env,
      stdio: 'pipe',
      shell: true,
    });
    webProc.stdout.on('data', (d) => process.stdout.write(`[WEB] ${d}`));
    webProc.stderr.on('data', (d) => process.stderr.write(`[WEB-ERR] ${d}`));

    await waitForHttp('http://127.0.0.1:3000');

    const pw = spawnSync('npx', ['playwright', 'test'], {
      cwd: path.join(rootDir, 'apps', 'web'),
      env: { ...env, PLAYWRIGHT_BASE_URL: 'http://127.0.0.1:3000' },
      stdio: 'inherit',
      shell: true,
    });
    exitCode = pw.status ?? 1;
  } finally {
    if (webProc) spawnSync('taskkill', ['/pid', String(webProc.pid), '/f', '/t']);
    if (apiProc) spawnSync('taskkill', ['/pid', String(apiProc.pid), '/f', '/t']);
    if (pg) await pg.stop();
  }
  process.exit(exitCode);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

