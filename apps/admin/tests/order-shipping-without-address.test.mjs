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

async function loadOrderReadiness() {
  const source = await readFile(
    path.resolve(directory, '../app/features/orders/detail/utils.ts'),
    'utf8',
  );
  const compiled = typescript.transpileModule(source, {
    compilerOptions: { module: typescript.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  const dependencies = {
    '@/app/features/orders/components/PaymentMeta': { getPaymentMethodLabel: () => '' },
    '@/app/features/orders/components/RefundBadges': { getRefundStatusLabel: () => '' },
    '@repo/shared': {
      isInvoiceEmailQueuedForNumber: () => false,
      shouldPollInvoiceEmail: () => false,
    },
  };
  vm.runInNewContext(compiled, {
    exports,
    require: (name) => dependencies[name] ?? requireFromTest(name),
  });
  return exports;
}

function shippingOrder(overrides = {}) {
  return {
    status: 'PROCESSING',
    fulfillment_method: 'SHIPPING',
    refund_status: 'NONE',
    receiver_name: 'Jane Doe',
    receiver_phone: '0123456789',
    shipping_address: null,
    zip_code: null,
    items: [{ id: 'item-1' }],
    ...overrides,
  };
}

test('missing address warns in the shipping confirmation without disabling the action', async () => {
  const { getOrderReadiness, canMoveOrderToShipping } = await loadOrderReadiness();
  const order = shippingOrder();
  const readiness = getOrderReadiness({ order, paymentReady: true });

  assert.deepEqual(Array.from(readiness.blockingIssues), []);
  assert.deepEqual(Array.from(readiness.warningIssues), [
    'Shipping address or postcode is missing.',
  ]);
  assert.equal(canMoveOrderToShipping({ order, paymentReady: true }), true);
});

test('missing payment still blocks shipping when the address is optional', async () => {
  const { canMoveOrderToShipping } = await loadOrderReadiness();
  assert.equal(canMoveOrderToShipping({ order: shippingOrder(), paymentReady: false }), false);
});
