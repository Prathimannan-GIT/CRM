/**
 * Runs Jest integration & security tests against DATABASE_URL if already reachable (CI/Docker),
 * otherwise boots local embedded PostgreSQL on port 5433 and stops it cleanly after tests.
 */
const { spawnSync } = require('child_process');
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

function parseDbTarget(dbUrl, defaultPort) {
  if (!dbUrl) return { host: '127.0.0.1', port: defaultPort };
  try {
    const parsed = new URL(dbUrl);
    return {
      host: parsed.hostname || '127.0.0.1',
      port: Number(parsed.port || 5432),
    };
  } catch {
    return { host: '127.0.0.1', port: defaultPort };
  }
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const defaultPort = Number(process.env.ZARA_LOCAL_PG_PORT || 5433);
  const envDbUrl = process.env.DATABASE_URL;
  const target = parseDbTarget(envDbUrl, defaultPort);
  const alreadyRunning = await checkPort(target.host, target.port);
  let pg = null;
  let effectiveDbUrl = envDbUrl;

  if (!alreadyRunning) {
    const localRunning = await checkPort('127.0.0.1', defaultPort);
    effectiveDbUrl = `postgresql://zara_admin:zara_dev_password@127.0.0.1:${defaultPort}/zara_crm`;
    if (!localRunning) {
      const { default: EmbeddedPostgres } = await import('embedded-postgres');
      const dataDir = path.join(rootDir, '.local-pg');
      const alreadyInitialised = fs.existsSync(path.join(dataDir, 'PG_VERSION'));
      pg = new EmbeddedPostgres({
        databaseDir: dataDir,
        user: 'zara_admin',
        password: 'zara_dev_password',
        port: defaultPort,
        persistent: true,
        initdbFlags: ['--encoding=UTF8', '--locale=C'],
      });
      if (!alreadyInitialised) await pg.initialise();
      await pg.start();
    }
  }

  let exitCode = 1;
  try {
    const res = spawnSync('npx', ['jest', '--runInBand'], {
      cwd: path.join(rootDir, 'apps', 'api'),
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: effectiveDbUrl,
      },
      stdio: 'inherit',
      shell: true,
    });
    exitCode = res.status ?? 1;
  } finally {
    if (pg) {
      await Promise.race([pg.stop().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
    }
  }
  process.exit(exitCode);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
