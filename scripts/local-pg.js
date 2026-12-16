/**
 * Local embedded PostgreSQL bootstrapper for environments without Docker/system Postgres.
 * Starts UTF-8 PostgreSQL on port 5433 (or ZYRA_LOCAL_PG_PORT) with database "zyra_crm".
 */
const path = require('path');
const fs = require('fs');

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres');
  const port = Number(process.env.ZYRA_LOCAL_PG_PORT || 5433);
  const dataDir = path.resolve(__dirname, '..', '.local-pg');
  const persistent = !process.argv.includes('--ephemeral');
  const alreadyInitialised = fs.existsSync(path.join(dataDir, 'PG_VERSION'));

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'zyra_admin',
    password: 'zyra_dev_password',
    port,
    persistent,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  if (!alreadyInitialised) {
    await pg.initialise();
  }
  await pg.start();

  try {
    await pg.createDatabase('zyra_crm');
  } catch (err) {
    if (!String(err.message || err).includes('already exists')) {
      throw err;
    }
  }

  console.log(`[ZYRA DB] Embedded PostgreSQL (UTF8) running at postgresql://zyra_admin:zyra_dev_password@127.0.0.1:${port}/zyra_crm`);

  const shutdown = async () => {
    console.log('\n[ZYRA DB] Stopping Embedded PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[ZYRA DB] Failed to start embedded PostgreSQL:', err);
  process.exit(1);
});
