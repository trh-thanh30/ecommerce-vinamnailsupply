import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { Pool } from 'pg';

import { seedBrands } from './seed-brands';
import { seedCategoriesJSON } from './seed-categories';
import { seedCoupons } from './seed-coupons';
import { seedTags } from './seed-tags';
import { seedTaxCategories } from './seed-tax-categories';
import { seedUkShipping } from './seed-uk-shipping';

let prisma: PrismaClient | undefined;

async function main() {
  console.log('🌱 Seeding production database...');
  console.log('🔗 DATABASE_URL:', process.env.DATABASE_URL);
  console.log('👤 Skipping demo account seed for production.');
  console.log(
    '🛡️  Production seed is create-only: existing records are not updated.',
  );

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not defined');
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  prisma = new PrismaClient({ adapter });

  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  await seedBrands(prisma, dataDir, { mode: 'create-only' });
  await seedCategoriesJSON(prisma, dataDir, { mode: 'create-only' });
  await seedTags(prisma, dataDir, { mode: 'create-only' });
  await seedTaxCategories(prisma, {
    mode: 'create-only',
    assignDefaultToProducts: false,
  });
  console.log('\n📦 Skipping product seed in production.');
  await seedUkShipping(prisma, { mode: 'create-only' });
  await seedCoupons(prisma, dataDir, { mode: 'create-only' });

  console.log('\n✅ Production database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding production database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma?.$disconnect();
  });
