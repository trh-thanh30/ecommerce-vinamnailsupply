import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const migrationPath = resolve(
  process.cwd(),
  'prisma/migrations/20260821000200_add_order_item_line_note_and_position/migration.sql',
);

describe('order item line migration', () => {
  const migrationSql = readFileSync(migrationPath, 'utf8');

  it('installs the old-application insert fallback before enforcing position', () => {
    const triggerIndex = migrationSql.indexOf(
      'CREATE TRIGGER "order_item_assign_position_if_missing"',
    );
    const notNullIndex = migrationSql.indexOf(
      'ALTER COLUMN "position" SET NOT NULL',
    );

    expect(triggerIndex).toBeGreaterThan(-1);
    expect(notNullIndex).toBeGreaterThan(triggerIndex);
    expect(migrationSql).toContain('IF NEW."position" IS NULL THEN');
    expect(migrationSql).toContain(
      'pg_advisory_xact_lock(hashtext(NEW."order_id"::text))',
    );
  });

  it('backfills existing rows before enforcing the constraint', () => {
    const backfillIndex = migrationSql.indexOf('UPDATE "order_item" AS item');
    const notNullIndex = migrationSql.indexOf(
      'ALTER COLUMN "position" SET NOT NULL',
    );

    expect(backfillIndex).toBeGreaterThan(-1);
    expect(notNullIndex).toBeGreaterThan(backfillIndex);
  });
});
