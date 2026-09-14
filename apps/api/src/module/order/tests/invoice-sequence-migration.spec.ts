import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const migrationPath = resolve(
  process.cwd(),
  'prisma/migrations/20260821000100_add_dynamic_invoice_prefix_sequences/migration.sql',
);
const vntMigrationPath = resolve(
  process.cwd(),
  'prisma/migrations/20260914000100_add_vnt_invoice_sequence/migration.sql',
);

describe('dynamic invoice prefix sequence migration', () => {
  const migrationSql = readFileSync(migrationPath, 'utf8');

  it('creates the ORD and INV counters without removing the legacy default counter', () => {
    expect(migrationSql).toContain("FROM (VALUES ('ORD'), ('INV'))");
    expect(migrationSql).not.toMatch(
      /DELETE\s+FROM\s+"invoice_sequence"[\s\S]*"key"\s*=\s*'default'/i,
    );
  });
});

describe('VNT invoice sequence migration', () => {
  const migrationSql = readFileSync(vntMigrationPath, 'utf8');

  it('creates an idempotent six-digit VNT counter without changing legacy counters', () => {
    expect(migrationSql).toContain("'VNT'");
    expect(migrationSql).toContain('ON CONFLICT ("key") DO UPDATE');
    expect(migrationSql).toMatch(/"padding"\s*=\s*6/);
    expect(migrationSql).not.toMatch(/DELETE\s+FROM\s+"invoice_sequence"/i);
  });
});
