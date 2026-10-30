import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function setup(props) {
  const source = readFileSync(
    new URL('../app/components/data-table/ResetRefreshButton.tsx', import.meta.url),
    'utf8',
  );
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  let busy = false;
  const pending = { current: false };
  const errors = [];
  const loadedModule = { exports: {} };
  const mocks = {
    react: {
      useState: () => [
        busy,
        (value) => {
          busy = value;
        },
      ],
      useRef: () => pending,
    },
    '@repo/shared': { useToast: () => ({ error: (message) => errors.push(message) }) },
    '@repo/ui/button': { Button: 'Button' },
    '@repo/ui/lib/utils': { cn: (...parts) => parts.filter(Boolean).join(' ') },
    'lucide-react': { RefreshCw: 'RefreshCw' },
  };
  new Function('require', 'module', 'exports', output)(
    (name) => (name === 'react/jsx-runtime' ? require(name) : mocks[name]),
    loadedModule,
    loadedModule.exports,
  );
  return { render: () => loadedModule.exports.ResetRefreshButton(props), errors };
}

test('resets first, refreshes even default controls, shows loading and prevents duplicate clicks', async () => {
  const calls = [];
  let finish;
  const request = new Promise((resolve) => {
    finish = resolve;
  });
  const harness = setup({
    onReset: () => calls.push('reset'),
    onRefresh: () => {
      calls.push('refresh');
      return request;
    },
  });
  const button = harness.render();
  assert.equal(button.props.title, 'Reset filters and refresh data.');
  const pending = button.props.onClick();
  await button.props.onClick();
  assert.deepEqual(calls, ['reset', 'refresh']);
  const loading = harness.render();
  assert.equal(loading.props.disabled, true);
  assert.equal(loading.props['aria-busy'], true);
  assert.match(loading.props.children[0].props.className, /animate-spin/);
  finish();
  await pending;
  assert.equal(harness.render().props.disabled, false);
});

test('releases loading and reports a refresh failure so the user can retry', async () => {
  const harness = setup({
    onReset: () => {},
    onRefresh: () => Promise.reject(new Error('Network unavailable')),
  });
  await harness.render().props.onClick();
  assert.equal(harness.render().props.disabled, false);
  assert.deepEqual(harness.errors, ['Network unavailable']);
});

test('does not reset or refresh while the current data is already fetching', async () => {
  let calls = 0;
  const harness = setup({
    isFetching: true,
    onReset: () => {
      calls++;
    },
    onRefresh: () => {
      calls++;
      return Promise.resolve();
    },
  });
  const button = harness.render();
  assert.equal(button.props.disabled, true);
  await button.props.onClick();
  assert.equal(calls, 0);
});

const pages = [
  [
    'wholesale-applications/WholesaleApplicationListView',
    'WholesaleApplicationListView',
    [['wholesale-applications', 'list']],
  ],
  [
    'orders/OrderListView',
    'OrderListView',
    [
      ['orders', 'list'],
      ['orders', 'stats'],
    ],
  ],
  [
    'orders/OrderRefundListView',
    'OrderRefundListView',
    [
      ['orders', 'refund-list'],
      ['orders', 'refund-stats'],
    ],
  ],
  ['reviews/ReviewListView', 'ReviewListView', [['reviews', 'list']]],
  ['reviews/ReviewReportListView', 'ReviewReportListView', [['review-reports', 'list']]],
  ['coupons/CouponListView', 'CouponListView', [['coupons', 'list']]],
  ['products/ProductListView', 'ProductListView', [['products']]],
  ['categories/CategoryListView', 'CategoryListView', [['categories']]],
  ['brands/BrandListView', 'BrandListView', [['brands']]],
  ['customers/CustomerListView', 'CustomerListView', [['customers']]],
  ['inventory/InventoryStockView', 'InventoryStockView', [['inventory']]],
  ['inventory/InventoryLogsView', 'InventoryLogsView', [['inventory', 'all-logs']]],
  ['settings/VatCategoryListView', 'VatCategoryListView', [['tax-categories']]],
  ['shipping-fees/ShippingFeeListView', 'ShippingFeeListView', [['shipping']]],
];

for (const [path, exportName, expectedKeys] of pages) {
  test(`${exportName} connects shared reset/refresh to its own query and keeps create after reset`, async () => {
    const calls = [];
    const stateChanges = [];
    const controls = {
      currentPage: 1,
      pageSize: 10,
      searchQuery: '',
      sortField: null,
      sortOrder: null,
      filters: {},
      status: 'ALL',
      dateRange: undefined,
      resetAll: () => calls.push('reset'),
    };
    const queryClient = {
      invalidateQueries: ({ queryKey }) => {
        calls.push(queryKey);
        return Promise.resolve();
      },
    };
    const keys = (root) => ({
      all: [root],
      lists: () => [root, 'list'],
      stats: () => [root, 'stats'],
      refundLists: () => [root, 'refund-list'],
      refundStats: () => [root, 'refund-stats'],
    });
    const apiKeys = {
      orderKeys: keys('orders'),
      couponKeys: keys('coupons'),
      reviewKeys: keys('reviews'),
      reviewReportKeys: keys('review-reports'),
      wholesaleApplicationKeys: keys('wholesale-applications'),
      productKeys: keys('products'),
      categoryKeys: keys('categories'),
      brandKeys: keys('brands'),
      customerKeys: keys('customers'),
      inventoryKeys: keys('inventory'),
      taxCategoryKeys: keys('tax-categories'),
      shippingKeys: keys('shipping'),
    };
    const source = readFileSync(new URL(`../app/views/${path}.tsx`, import.meta.url), 'utf8');
    const output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const mocks = {
      react: {
        useMemo: (compute) => compute(),
        useCallback: (callback) => callback,
        useState: (initial) => [initial, (value) => stateChanges.push(value)],
      },
      '@tanstack/react-query': { useQueryClient: () => queryClient, useIsFetching: () => 0 },
      '@/app/hooks/use-table-controls': { useTableControls: () => controls },
      '@/app/hooks/use-debounce': { useDebounce: (value) => value },
      '@/app/features/auth/hooks/use-auth': { useAuth: () => ({ user: { role: 'ADMIN' } }) },
      '@repo/shared': { useToast: () => ({}) },
      '@repo/ui/lib/utils': { cn: (...parts) => parts.filter(Boolean).join(' ') },
    };
    const loadedModule = { exports: {} };
    new Function('require', 'module', 'exports', output)(
      (name) => {
        if (name === 'react/jsx-runtime') return require(name);
        return (
          mocks[name] ??
          new Proxy(
            {},
            {
              get: (_target, key) => {
                if (key === '__esModule') return true;
                if (key in apiKeys) return apiKeys[key];
                if (String(key).startsWith('use'))
                  return () => ({ isFetching: false, isPending: false });
                return String(key);
              },
            },
          )
        );
      },
      loadedModule,
      loadedModule.exports,
    );
    const tree = loadedModule.exports[exportName]();
    const nodes = [];
    function collect(node) {
      if (!node || typeof node !== 'object') return;
      nodes.push(node);
      for (const child of [node.props?.children].flat()) collect(child);
    }
    collect(tree);
    const button = nodes.find((node) => node.type === 'ResetRefreshButton');
    assert.ok(button, 'page must use the shared button');
    button.props.onReset();
    await button.props.onRefresh();
    assert.deepEqual(calls, ['reset', ...expectedKeys]);
    const createLink = nodes.findIndex(
      (node) => node.type === 'default' && /\/(create|new)$/.test(node.props?.href ?? ''),
    );
    if (createLink >= 0) assert.ok(nodes.indexOf(button) < createLink);
    if (exportName === 'CouponListView') {
      const table = nodes.find((node) => node.type === 'CouponTable');
      assert.equal(
        table.props.controls,
        controls,
        'coupon filters must share the parent reset state',
      );
    }
    if (exportName === 'ShippingFeeListView') {
      assert.equal(nodes.find((node) => node.type === 'ShippingFeeTable').props.controls, controls);
    }
    if (exportName === 'InventoryStockView') assert.deepEqual(stateChanges, [false]);
    if (exportName === 'InventoryLogsView') assert.deepEqual(stateChanges, ['ALL', '', {}]);
  });
}
