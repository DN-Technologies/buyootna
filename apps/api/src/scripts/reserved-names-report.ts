/**
 * Lists the accounts and profiles whose name is already reserved for
 * Buyootna («بيوتنا», "Buyootna", «دعم بيوتنا», «إدارة بيوتنا»...; the
 * rule is in core/content-filter/reserved-names.ts). Read only: it renames
 * nobody, the owner reviews the list and decides.
 *
 *   pnpm --filter api reserved-names:report            on the DATABASE_URL in apps/api/.env
 *   pnpm --filter api reserved-names:report --json     the same, as JSON
 *
 * On a server, inside the API container:
 *
 *   docker compose run --rm api node dist/src/scripts/reserved-names-report.js
 *
 * Its connection is opened read-only (default_transaction_read_only), so
 * even a mistake here can't write.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

import { findReservedNames } from '../core/content-filter/reserved-names-report';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set (apps/api/.env).');
  const host = new URL(url).hostname;

  const pool = new Pool({
    connectionString: url,
    options: '-c default_transaction_read_only=on',
  });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    const matches = await findReservedNames(prisma);
    if (process.argv.includes('--json')) {
      console.log(JSON.stringify({ host, matches }, null, 2));
      return;
    }
    console.log(`Reserved names on "${host}" (read only, nobody renamed):`);
    if (matches.length === 0) {
      console.log('  none');
      return;
    }
    for (const m of matches) {
      console.log(
        `  ${m.table}\t${m.id}\tuser ${m.userId ?? '-'}\t«${m.name}»`,
      );
    }
    console.log(`${matches.length} found.`);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e: Error) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
