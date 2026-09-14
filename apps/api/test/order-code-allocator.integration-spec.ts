import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import type { PrismaService } from '../src/database/prisma/prisma.service';
import { OrderRepository } from '../src/module/order/repository/order.repository';
import { GenerateOrderCodeUseCase } from '../src/module/order/use-cases/gen-code.usecase';
import { ORDER_CODE_PREFIX } from '../src/module/order/utils/order-code-prefix';

const databaseUrl = process.env.ORDER_CODE_TEST_DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'ORDER_CODE_TEST_DATABASE_URL is required for order-code integration tests',
  );
}

describe('Order code allocator PostgreSQL integration', () => {
  const schema = `order_code_test_${randomUUID().replaceAll('-', '')}`;
  const adminPool = new Pool({ connectionString: databaseUrl });
  let clientA: PrismaClient;
  let clientB: PrismaClient;

  beforeAll(async () => {
    await adminPool.query(`CREATE SCHEMA "${schema}"`);
    await adminPool.query(`
      CREATE TABLE "${schema}"."order" (
        "order_code" text NOT NULL UNIQUE
      )
    `);

    clientA = createClient(databaseUrl, schema);
    clientB = createClient(databaseUrl, schema);
    await Promise.all([clientA.$connect(), clientB.$connect()]);
  });

  afterAll(async () => {
    await Promise.all([clientA?.$disconnect(), clientB?.$disconnect()]);
    await adminPool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await adminPool.end();
  });

  beforeEach(async () => {
    await adminPool.query(`TRUNCATE TABLE "${schema}"."order"`);
  });

  it('fills canonical gaps in ascending order and ignores noncanonical codes', async () => {
    await adminPool.query(
      `INSERT INTO "${schema}"."order" ("order_code") VALUES ($1), ($2), ($3), ($4), ($5)`,
      ['ORD000001', 'ORD000003', 'ORD000005', 'ORD999999999', 'ORD-ADMIN-001'],
    );
    const allocator = createAllocator(clientA);

    const codes = await withSchemaTransaction(clientA, schema, (tx) =>
      allocator.generateOrderCodeBatch(ORDER_CODE_PREFIX.STANDARD, 3, tx),
    );

    expect(codes).toEqual(['ORD000002', 'ORD000004', 'ORD000006']);
  });

  it('allocates distinct gaps when two transactions run concurrently', async () => {
    await adminPool.query(
      `INSERT INTO "${schema}"."order" ("order_code") VALUES ($1), ($2)`,
      ['ORD000001', 'ORD000003'],
    );

    const allocateAndInsert = (client: PrismaClient) =>
      withSchemaTransaction(client, schema, async (tx) => {
        const code = await createAllocator(client).generateOrderCode(
          ORDER_CODE_PREFIX.STANDARD,
          tx,
        );

        // Keep the first transaction open long enough for the second request
        // to contend for the transaction-scoped advisory lock.
        await new Promise((resolve) => setTimeout(resolve, 75));
        await tx.$executeRaw`
          INSERT INTO "order" ("order_code") VALUES (${code})
        `;

        return code;
      });

    const codes = await Promise.all([
      allocateAndInsert(clientA),
      allocateAndInsert(clientB),
    ]);

    expect(codes.sort()).toEqual(['ORD000002', 'ORD000004']);
  });

  it('fills gaps independently for storefront ORD and admin VNT prefixes', async () => {
    await adminPool.query(
      `INSERT INTO "${schema}"."order" ("order_code") VALUES ($1), ($2), ($3), ($4)`,
      ['ORD000001', 'ORD000003', 'VNT000001', 'VNT000002'],
    );
    const allocator = createAllocator(clientA);

    const codes = await withSchemaTransaction(clientA, schema, async (tx) =>
      Promise.all([
        allocator.generateOrderCode(ORDER_CODE_PREFIX.STANDARD, tx),
        allocator.generateOrderCode(ORDER_CODE_PREFIX.IN_STORE_CASH, tx),
      ]),
    );

    expect(codes).toEqual(['ORD000002', 'VNT000003']);
  });
});

function createClient(connectionString: string, schema: string) {
  const pool = new Pool({ connectionString, max: 2 });

  return new PrismaClient({
    adapter: new PrismaPg(pool, { schema, disposeExternalPool: true }),
  });
}

function createAllocator(client: PrismaClient) {
  const repository = new OrderRepository(client as unknown as PrismaService);
  return new GenerateOrderCodeUseCase(repository);
}

function withSchemaTransaction<T>(
  client: PrismaClient,
  schema: string,
  callback: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return client.$transaction(async (tx) => {
    await tx.$queryRaw<Array<{ set_config: string }>>`
      SELECT set_config('search_path', ${schema}, true)
    `;
    return callback(tx);
  });
}
