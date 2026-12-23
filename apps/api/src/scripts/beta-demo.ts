/**
 * Demo data for Buyootna Beta: 5 companies, 5 offices and 20 live ads
 * (core/demo-data/beta-demo.ts). Development only (APP_ENV=development);
 * re-running replaces them, `clear` removes them.
 *
 *   dev server: Actions › Deploy Dev › Run workflow › beta_demo: seed (or clear)
 *   by hand:    docker compose run --rm api node dist/src/scripts/beta-demo.js seed
 *   local:      APP_ENV=development pnpm --filter api beta:demo seed
 *
 * The accounts sign in with email + BETA_DEMO_PASSWORD (default below):
 * company1..5@beta.buyootna.dev and office1..5@beta.buyootna.dev.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import {
  assertDevelopment,
  clearBetaDemo,
  runBetaDemo,
} from '../core/demo-data/beta-demo';

// Demo accounts on the development server only (seed data, no real users)
const DEFAULT_PASSWORD = 'BetaDemo@2026';

async function main() {
  const what = process.argv[2];
  if (what !== 'seed' && what !== 'clear') {
    console.log('Usage: beta-demo <seed | clear>');
    process.exit(1);
  }
  assertDevelopment();

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
  try {
    if (what === 'clear') await clearBetaDemo(prisma);
    else
      await runBetaDemo(prisma, {
        password: process.env.BETA_DEMO_PASSWORD || DEFAULT_PASSWORD,
      });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((e: Error) => {
  console.error(`✗ ${e.message}`);
  process.exit(1);
});
