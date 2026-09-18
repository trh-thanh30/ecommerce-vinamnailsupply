import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import typescript from 'typescript';

const requireFromTest = createRequire(import.meta.url);
const directory = path.dirname(fileURLToPath(import.meta.url));

async function loadOrderActivities() {
  const source = await readFile(
    path.resolve(directory, '../app/features/orders/detail/utils.ts'),
    'utf8',
  );
  const compiled = typescript.transpileModule(source, {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  const dependencies = {
    '@/app/features/orders/components/PaymentMeta': {
      getPaymentMethodLabel: (method) =>
        ({ CASH: 'Cash', CARD: 'Card', BANK_TRANSFER: 'Bank Transfer' })[method] ?? 'Not set',
    },
    '@/app/features/orders/components/RefundBadges': { getRefundStatusLabel: () => '' },
  };
  vm.runInNewContext(compiled, {
    exports,
    require: (name) => dependencies[name] ?? requireFromTest(name),
  });
  return exports.buildOrderActivities;
}

test('order edit activity shows previous and new order date and payment method', async () => {
  const buildOrderActivities = await loadOrderActivities();
  const order = {
    created_at: '2026-08-20T12:00:00.000Z',
    source: 'ADMIN',
    status: 'PENDING',
    items: [],
    metadata: {
      editHistory: [
        {
          id: 'edit-1',
          type: 'PAYMENT_METHOD',
          actor: { userId: 'admin-1', displayName: 'admin@example.com' },
          reason: '',
          changes: {
            created_at: {
              before: '2026-08-10T23:30:00.000Z',
              after: '2026-08-20T12:00:00.000Z',
            },
            payment_method: { before: 'CASH', after: 'CARD' },
          },
          createdAt: '2026-08-21T09:00:00.000Z',
        },
      ],
    },
  };

  const activity = buildOrderActivities({ order, refunds: [] }).find(
    (entry) => entry.key === 'order-edit-edit-1',
  );

  assert.equal(
    activity?.description,
    'admin@example.com updated order date (August 11, 2026 at 00:30 → August 20, 2026 at 13:00), payment method (Cash → Card).',
  );
});
