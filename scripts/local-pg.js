/**
 * Local embedded PostgreSQL bootstrapper for environments without Docker/system Postgres.
 * Starts UTF-8 PostgreSQL on port 5433 (or ZARA_LOCAL_PG_PORT) with database "zara_crm".
 */
const path = require('path');
const fs = require('fs');

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const port = Number(process.env.ZARA_LOCAL_PG_PORT || 5433);
  const dataDir = path.resolve(__dirname, '..', '.local-pg');
  const persistent = !process.argv.includes('--ephemeral');
  const alreadyInitialised = fs.existsSync(path.join(dataDir, 'PG_VERSION'));

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'zara_admin',
    password: 'zara_dev_password',
    port,
    persistent,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  if (!alreadyInitialised) {
    await pg.initialise();
  }
  await pg.start();

  try {
    await pg.createDatabase('zara_crm');
  } catch (err) {
    if (!String(err.message || err).includes('already exists')) {
      throw err;
    }
  }

  console.log(`[ZARA DB] Embedded PostgreSQL (UTF8) running at postgresql://zara_admin:zara_dev_password@127.0.0.1:${port}/zara_crm`);

  const shutdown = async () => {
    console.log('\n[ZARA DB] Stopping Embedded PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[ZARA DB] Failed to start embedded PostgreSQL:', err);
  process.exit(1);
});
