import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not defined in environment');
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const activeProducts = await prisma.product.findMany({
    where: { is_deleted: false },
    select: { id: true, name: true, sku: true, is_deleted: true },
  });

  const deletedProducts = await prisma.product.findMany({
    where: { is_deleted: true },
    select: { id: true, name: true, sku: true, is_deleted: true },
  });

  console.log('Active Products:', activeProducts.length, activeProducts);
  console.log('Deleted Products:', deletedProducts.length, deletedProducts);

  await prisma.$disconnect();
  await pool.end();
}

main().catch(console.error);
