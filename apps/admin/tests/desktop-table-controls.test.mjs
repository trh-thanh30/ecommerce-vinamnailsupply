import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (file) => readFile(new URL(`../app/${file}`, import.meta.url), 'utf8');

test('category table uses the shared badge and does not bold its created date', async () => {
  const source = await read('views/categories/CategoryListView.tsx');
  const status = source.slice(
    source.indexOf("header: 'Status'"),
    source.indexOf("header: 'Actions'"),
  );
  assert.match(status, /<Badge variant=\{category.is_active \? 'success' : 'error'\}/);
  assert.doesNotMatch(status, /text-emerald-500|text-red-500|font-semibold/);
});

test('table status implementations no longer define their own badge color helpers', async () => {
  for (const file of [
    'views/brands/BrandListView.tsx',
    'views/settings/VatCategoryListView.tsx',
    'views/categories/CategoryProductsList.tsx',
    'views/products/components/ProductStatusBadge.tsx',
  ]) {
    assert.doesNotMatch(await read(file), /function getStatusBadgeClass|const statusColors/);
  }
});

test('directory desktop action cells reuse the shared menu', async () => {
  for (const file of [
    'views/brands/BrandListView.tsx',
    'views/customers/CustomerListView.tsx',
    'views/categories/CategoryListView.tsx',
    'views/settings/VatCategoryListView.tsx',
    'views/orders/OrderRefundListView.tsx',
    'features/coupons/components/CouponTable.tsx',
    'features/shipping-fees/components/ShippingFeeTable.tsx',
  ]) {
    assert.match(await read(file), /<DesktopTableActions/, file);
  }
});

test('desktop menus retain delete confirmations and shipping state changes', async () => {
  for (const [file, mutation] of [
    ['views/brands/BrandListView.tsx', 'deleteBrand.mutate'],
    ['views/customers/CustomerListView.tsx', 'deleteCustomer.mutate'],
    ['views/categories/CategoryListView.tsx', 'deleteCategory.mutate'],
    ['features/coupons/components/CouponTable.tsx', 'deleteCoupon.mutate'],
    ['features/shipping-fees/components/ShippingFeeTable.tsx', 'deleteShippingRate(rate)'],
  ]) {
    const source = await read(file);
    const start = source.indexOf("header: 'Actions'");
    const mobile = source.indexOf('const renderMobileCard', start);
    const desktop = source.slice(start, mobile);
    assert.ok(desktop.includes(mutation), `${file}: delete action missing`);
    assert.match(desktop, /confirm:/, `${file}: confirmation missing`);
  }
  const shipping = await read('features/shipping-fees/components/ShippingFeeTable.tsx');
  assert.match(
    shipping.slice(
      shipping.indexOf("header: 'Actions'"),
      shipping.indexOf('const renderMobileCard'),
    ),
    /toggleShippingRateActive\(rate\)/,
  );
});

test('desktop controls share compact badges and preserve confirmation outside the popup', async () => {
  const css = await read('globals.css');
  const badge = await read('components/Badge.tsx');
  const actions = await read('components/data-table/DesktopTableActions.tsx');
  assert.doesNotMatch(css, /data-slot='badge'|data-table-badge/);
  assert.match(badge, /rounded-md border-0 px-2 py-1 text-xs font-medium/);
  assert.match(badge, /bg-emerald-50 text-emerald-700/);
  assert.match(badge, /bg-amber-50 text-amber-700/);
  assert.match(actions, /<MoreHorizontal/);
  assert.match(actions, /<ConfirmDialog/);
  assert.match(actions, /<\/Popover>[\s\S]*<ConfirmDialog/);
  assert.match(actions, /disabled=\{action.disabled\}/);
  assert.match(actions, /setIsOpen\(false\)/);
});

test('standalone tables use shared component styles instead of global CSS hooks', async () => {
  const css = await read('globals.css');
  assert.doesNotMatch(css, /data-admin-table|Standalone Admin tables/);
  const table = await read('components/data-table/Table.tsx');
  assert.match(table, /md:\[&>thead>tr>th\]:h-11/);
  assert.match(table, /md:\[&>tbody>tr>td:not\(\[colspan\]\)\]:p-3/);
  assert.match(table, /export function NativeTable/);
  assert.match(table, /return <table/);
  const invoice = await read('features/orders/components/OrderInvoice.tsx');
  assert.doesNotMatch(invoice, /data-admin-table|data-table\/Table/);
});
