import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { Pool } from 'pg';
import { buildInvoiceProductionAudit } from '../src/module/order/audits/invoice-production-audit';

type CliOptions = {
  outputPath?: string;
  failOnBlockers: boolean;
};

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is not defined');
  }

  const pool = new Pool({ connectionString, max: 2 });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const { orders, sequences } = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');

        const [orders, sequences] = await Promise.all([
          tx.order.findMany({
            orderBy: { id: 'asc' },
            select: {
              id: true,
              order_code: true,
              invoice_number: true,
              invoice_issued_at: true,
              status: true,
              refund_status: true,
              total_amount: true,
              created_at: true,
              payments: {
                orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
                select: {
                  payment_method: true,
                  status: true,
                  amount: true,
                  group_ref: true,
                },
              },
            },
          }),
          tx.invoiceSequence.findMany({
            where: { key: { in: ['ORD', 'INV'] } },
            orderBy: { key: 'asc' },
          }),
        ]);

        return { orders, sequences };
      },
      { isolationLevel: 'RepeatableRead' },
    );
    const report = buildInvoiceProductionAudit(orders, sequences);
    const output = `${JSON.stringify(report, null, 2)}\n`;

    if (options.outputPath) {
      const outputPath = resolve(options.outputPath);
      await mkdir(dirname(outputPath), { recursive: true });
      await writeFile(outputPath, output, { encoding: 'utf8', flag: 'wx' });
      console.error(`Invoice audit report written to ${outputPath}`);
    } else {
      process.stdout.write(output);
    }

    if (options.failOnBlockers && !report.readiness.safeToDeploy) {
      process.exitCode = 2;
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

function parseOptions(args: string[]): CliOptions {
  const options: CliOptions = { failOnBlockers: false };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === '--') continue;

    if (arg === '--fail-on-blockers') {
      options.failOnBlockers = true;
      continue;
    }

    if (arg === '--output') {
      const outputPath = args[index + 1];
      if (!outputPath) throw new Error('--output requires a file path');
      options.outputPath = outputPath;
      index += 1;
      continue;
    }

    if (arg === '--apply' || arg?.startsWith('--apply=')) {
      throw new Error(
        'This command is permanently dry-run only and does not support --apply.',
      );
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Invoice audit failed',
  );
  process.exitCode = 1;
});
