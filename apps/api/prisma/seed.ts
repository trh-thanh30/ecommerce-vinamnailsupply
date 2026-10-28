import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, user_role, user_status } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';
import { Pool } from 'pg';

import { seedBrands } from './seed-brands';
import { seedCategoriesJSON } from './seed-categories';
import { seedCoupons } from './seed-coupons';
import { seedProductsJSON } from './seed-products';
import { seedTags } from './seed-tags';
import { seedTaxCategories } from './seed-tax-categories';
import { seedUkShipping } from './seed-uk-shipping';

let prisma: PrismaClient;

function readSeedNumber(name: string, fallback: number) {
  const rawValue = process.env[name];
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }
  const parsedValue = Number(rawValue);
  if (!Number.isInteger(parsedValue) || parsedValue < 0) {
    throw new Error(`${name} must be a non-negative integer.`);
  }

  return parsedValue;
}

type SeedUserInput = {
  email: string;
  password: string;
  username: string;
  role: user_role;
  status: user_status;
  is_verified: boolean;
};

async function upsertSeedUser(data: SeedUserInput) {
  const [userByEmail, userByUsername] = await Promise.all([
    prisma.user.findUnique({ where: { email: data.email } }),
    prisma.user.findUnique({ where: { username: data.username } }),
  ]);

  if (userByEmail && userByUsername && userByEmail.id !== userByUsername.id) {
    throw new Error(
      `Cannot seed user ${data.email}/${data.username}: email and username belong to different existing users.`,
    );
  }

  const existingUser = userByEmail ?? userByUsername;

  if (existingUser) {
    return prisma.user.update({
      where: { id: existingUser.id },
      data,
    });
  }

  return prisma.user.create({ data });
}

async function main() {
  console.log('🌱 Seeding database...');
  console.log('🔗 DATABASE_URL:', process.env.DATABASE_URL);

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not defined');
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  prisma = new PrismaClient({ adapter });

  const hashedPassword = await bcrypt.hash('password123', 12);

  // Create admin user
  const adminUser = await upsertSeedUser({
    email: 'admin@example.com',
    password: hashedPassword,
    username: 'admin',
    role: user_role.ADMIN,
    status: user_status.ACTIVE,
    is_verified: true,
  });

  // Create staff user
  const staffUser = await upsertSeedUser({
    email: 'staff@example.com',
    password: hashedPassword,
    username: 'staff',
    role: user_role.STAFF,
    status: user_status.ACTIVE,
    is_verified: true,
  });

  // Create regular users
  const user1 = await upsertSeedUser({
    email: 'user1@example.com',
    password: hashedPassword,
    username: 'user1',
    role: user_role.USER,
    status: user_status.ACTIVE,
    is_verified: true,
  });

  const user2 = await upsertSeedUser({
    email: 'user2@example.com',
    password: hashedPassword,
    username: 'user2',
    role: user_role.USER,
    status: user_status.ACTIVE,
    is_verified: false, // Unverified user
  });

  const inactiveUser = await upsertSeedUser({
    email: 'inactive@example.com',
    password: hashedPassword,
    username: 'inactive_user',
    role: user_role.USER,
    status: user_status.INACTIVE,
    is_verified: true,
  });

  // ----------------------------------------------------------------------
  // PRODUCT SEEDING FROM JSON
  // ----------------------------------------------------------------------
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  await seedBrands(prisma, dataDir);
  await seedCategoriesJSON(prisma, dataDir);
  await seedTags(prisma, dataDir);
  await seedTaxCategories(prisma);

  const productSeedLimit = readSeedNumber('SEED_PRODUCTS_LIMIT', 0);
  const productSeedOffset = readSeedNumber('SEED_PRODUCTS_OFFSET', 0);

  // Product seeding is opt-in so the regular development seed remains fast.
  if (productSeedLimit > 0) {
    await seedProductsJSON(
      prisma,
      dataDir,
      productSeedLimit,
      productSeedOffset,
    );
  } else {
    console.log('\n📦 Product seed skipped (SEED_PRODUCTS_LIMIT=0).');
  }

  // 8. Seed UK shipping configuration
  await seedUkShipping(prisma);

  // 9. Seed coupons
  await seedCoupons(prisma, dataDir);

  console.log('\n✅ Global database seed completed successfully!');
  console.log('📊 Created users:');
  console.log(`   - Admin: ${adminUser.email} (${adminUser.role})`);
  console.log(`   - Staff: ${staffUser.email} (${staffUser.role})`);
  console.log(`   - User1: ${user1.email} (${user1.role})`);
  console.log(`   - User2: ${user2.email} (${user2.role}) - Unverified`);
  console.log(`   - Inactive: ${inactiveUser.email} (${inactiveUser.status})`);
  console.log('');
  console.log('🔐 All passwords: password123');
  console.log('🔑 Admin login: admin@example.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
