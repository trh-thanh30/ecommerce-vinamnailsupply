import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const read = (file) => readFile(new URL(`../app/views/overview/${file}`, import.meta.url), 'utf8');
const [overview, stats, chart, stock, orders, products] = await Promise.all(
  [
    'OverviewView.tsx',
    'components/StatsCards.tsx',
    'components/RevenueChart.tsx',
    'components/LowStockAlerts.tsx',
    'components/RecentOrders.tsx',
    'components/TopSellingProducts.tsx',
  ].map(read),
);

test('dashboard defaults to This month and shares its period with KPI cards and chart', () => {
  assert.ok(overview.includes("useState<'day' | 'month'>('month')"));
  assert.ok(overview.includes('useDashboardStats(period)'));
  assert.ok(overview.includes('defaultPeriod={period}'));
  assert.ok(overview.includes('defaultRange={statsData.range}'));
  assert.ok(overview.includes('aria-pressed={period === value}'));
  assert.ok(overview.includes('isFetching: isStatsFetching'));
  assert.ok(overview.includes('disabled={isStatsFetching}'));
  assert.ok(overview.includes('aria-busy={isStatsFetching && period === value}'));
  assert.match(overview, /<LoaderCircle[^>]*animate-spin/);
  assert.ok(overview.includes("'Today'"));
  assert.ok(overview.includes('This month'));
  assert.match(overview, /md:auto-rows-fr md:grid-cols-2 lg:grid-cols-12/);
  assert.match(stock, /<Card className="[^"]*h-full/);
});

test('KPI cards use shared currency, standalone icons and plain trend text', () => {
  assert.ok(stats.includes('formatCurrency(value)'));
  assert.ok(stats.includes('formatValue(stat.previousValue)'));
  assert.ok(stats.includes("stat.trend === 'down'"));
  assert.ok(stats.includes("toLocaleString('en-GB')"));
  assert.match(stats, /sm:grid-cols-2 lg:grid-cols-4/);
  assert.ok(!/DollarSign|bg-muted\/50|bg-emerald-100|bg-red-100|rounded-full/.test(stats));
});

test('chart has one header padding layer and compact accessible metric selectors', () => {
  assert.match(chart, /<CardHeader className="[^"]*p-0 md:p-0/);
  const selector = chart.slice(
    chart.indexOf('{Object.keys(chartConfig)'),
    chart.indexOf('</CardHeader>'),
  );
  assert.ok(selector.includes('type="button"'));
  assert.ok(selector.includes('aria-pressed={isActive}'));
  assert.ok(selector.includes('focus-visible:'));
  assert.ok(selector.includes('setActiveChart(chart)'));
  assert.ok(!/totals\[chart\]|rounded-2xl|border-\(--color-primary\)/.test(selector));
  assert.ok(chart.includes('Selected range'));
  assert.ok(chart.includes('formatCurrency(totals[activeChart])'));
});

test('chart axes and tooltip use shared GBP formatting while queries/reset remain intact', () => {
  assert.ok(chart.includes('formatCurrency(value)'));
  assert.ok(chart.includes('formatter={(value) =>'));
  assert.ok(chart.includes('formatCurrency(Number(value))'));
  assert.ok(!/DollarSign|return `\$/.test(chart));
  assert.ok(chart.includes('useDashboardChart(from, to, precision)'));
  assert.ok(chart.includes('onClick={handleReset}'));
  assert.ok(chart.includes('setDate={setDateRange}'));
});

test('metric selector keeps two columns in the narrow tablet chart panel', () => {
  const group = chart.slice(
    chart.indexOf('role="group"'),
    chart.indexOf('{Object.keys(chartConfig)'),
  );
  assert.match(group, /sm:grid-cols-2[^"]*lg:grid-cols-4/);
  assert.ok(!group.includes('sm:grid-cols-4'));
});

test('mobile chart metrics stay in one scrollable row without changing tablet grid', () => {
  const group = chart.slice(
    chart.indexOf('role="group"'),
    chart.indexOf('{Object.keys(chartConfig)'),
  );
  assert.match(group, /flex-nowrap[^"]*overflow-x-auto/);
  assert.ok(group.includes('sm:grid'));
  assert.ok(group.includes('sm:overflow-visible'));
  assert.ok(chart.includes('shrink-0 whitespace-nowrap'));
});

test('mobile chart uses smaller dimensions and fewer ticks while desktop sizes stay intact', () => {
  assert.ok(chart.includes('h-[190px] w-full sm:h-[320px]'));
  assert.ok(chart.includes("width={isMobile ? (activeChart === 'revenue' ? 64 : 40) : 76}"));
  assert.ok(chart.includes('tickCount={isMobile ? 3 : 5}'));
  assert.ok(chart.includes('minTickGap={isMobile ? 48 : 32}'));
  assert.match(chart, /isMobile\s*\?\s*\{ left: 0, right: 4, top: 4, bottom: 0 \}/);
  assert.ok(chart.includes('sr-only sm:not-sr-only'));
});

test('mobile chart breakpoint subscribes to resize and cleans up without changing chart query', () => {
  assert.ok(chart.includes("'(max-width: 639px)'"));
  assert.ok(chart.includes('useSyncExternalStore('));
  assert.ok(chart.includes("addEventListener('change', onChange)"));
  assert.ok(chart.includes("removeEventListener('change', onChange)"));
  assert.ok(chart.includes('useDashboardChart(from, to, precision)'));
});

test('chart breakpoint snapshots follow viewport changes and unsubscribe cleanly', () => {
  const source = chart.slice(
    chart.indexOf('const mobileChartQuery'),
    chart.indexOf('export function RevenueChart'),
  );
  const script = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const listeners = new Set();
  const media = {
    matches: false,
    addEventListener(type, listener) {
      assert.equal(type, 'change');
      listeners.add(listener);
    },
    removeEventListener(type, listener) {
      assert.equal(type, 'change');
      listeners.delete(listener);
    },
  };
  const functions = new Function(
    'window',
    `${script}\nreturn { subscribeToMobileChart, getMobileChartSnapshot, getServerMobileChartSnapshot };`,
  )({
    matchMedia(query) {
      assert.equal(query, '(max-width: 639px)');
      return media;
    },
  });
  assert.equal(functions.getServerMobileChartSnapshot(), false);
  assert.equal(functions.getMobileChartSnapshot(), false);
  let notifications = 0;
  const unsubscribe = functions.subscribeToMobileChart(() => {
    notifications += 1;
  });
  assert.equal(listeners.size, 1);
  media.matches = true;
  for (const listener of listeners) listener();
  assert.equal(notifications, 1);
  assert.equal(functions.getMobileChartSnapshot(), true);
  unsubscribe();
  assert.equal(listeners.size, 0);
  media.matches = false;
  for (const listener of listeners) listener();
  assert.equal(notifications, 1);
  assert.equal(functions.getMobileChartSnapshot(), false);
});

test('Low Stock remains a five-item preview with a top-aligned empty state', () => {
  assert.ok(stock.includes('useLowStock(5)'));
  assert.ok(stock.includes('Showing up to 5 items'));
  const empty = stock.slice(stock.indexOf('products.length === 0'), stock.indexOf('products.map'));
  assert.ok(!/h-full|min-h-40/.test(empty));
  assert.ok(stock.includes('href="/inventory"'));
  for (const label of ['Stock', 'Minimum', 'SKU']) assert.ok(stock.includes(`>${label}</dt>`));
  assert.ok(stock.includes('<Table>'));
});

test('recent orders reuse status config, currency and date helpers without changing navigation', () => {
  assert.ok(orders.includes('useRecentOrders(5)'));
  assert.ok(orders.includes('statusConfig'));
  assert.ok(!orders.includes('const statusMap'));
  assert.equal((orders.match(/formatCurrency\(order.amount\)/g) ?? []).length, 2);
  assert.ok(orders.includes("formatDate(order.date, { showTime: true, month: 'short' })"));
  for (const label of ['Customer', 'Email', 'Amount', 'Created'])
    assert.ok(orders.includes(`>${label}</dt>`));
  assert.ok(orders.includes('href={`/orders/${order.id}`}'));
  assert.ok(orders.includes('<Table>'));
});

test('top products preserve ranking, images, sorting and both layouts', () => {
  assert.ok(products.includes('useTopProducts(sortBy, 5)'));
  assert.ok(products.includes('<ProductThumb image={product.image} name={product.name} />'));
  assert.ok(products.includes('value="revenue"'));
  assert.ok(products.includes('value="sales"'));
  assert.ok(products.includes('formatCurrency(product.revenue)'));
  assert.ok(products.includes('<Table>'));
});

test('recent orders use shared status badges and lighter table typography', () => {
  assert.ok(orders.includes('<Badge variant={config.variant}'));
  assert.ok(orders.includes("from '@/app/components/Badge'"));
  const table = orders.slice(orders.indexOf('<Table>'));
  assert.ok(table.includes('<RecentOrderStatus status={order.status} />'));
  assert.ok(!orders.includes('data-variant={config.variant}'));
  assert.ok(!/tracking-\[0.16em\]|font-mono text-sm font-bold/.test(table));
  assert.ok(table.includes('font-normal tabular-nums'));
  assert.ok(orders.includes('useRecentOrders(5)'));
});

test('top products keep uncropped images and flat ranking/sort controls', () => {
  assert.ok(!products.includes('object-cover'));
  assert.ok(!products.includes('rounded-full bg-muted'));
  assert.ok(!products.includes('font-mono text-sm font-bold'));
  const sorting = products.slice(products.indexOf('<Tabs'), products.indexOf('</Tabs>'));
  assert.ok(!/uppercase|tracking-wider|font-bold|h-8 border/.test(sorting));
  assert.ok(sorting.includes('data-[state=active]:shadow-none'));
  assert.ok(products.includes('useTopProducts(sortBy, 5)'));
});

test('shared short-month dates keep existing long-date defaults and store timezone', async () => {
  const source = await readFile(
    new URL('../../../packages/shared/src/utils/date.ts', import.meta.url),
    'utf8',
  );
  const script = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const dates = {};
  new Function('exports', script)(dates);
  for (const value of ['2026-10-04T00:00:00Z', '2026-01-04T23:30:00Z']) {
    for (const showTime of [false, true]) {
      const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'Europe/London',
        ...(showTime && { hour: '2-digit', minute: '2-digit', hour12: false }),
      };
      assert.equal(
        dates.formatDate(value, { showTime }),
        new Date(value).toLocaleDateString('en-US', options),
      );
      assert.equal(
        dates.formatDate(value, { showTime, month: 'short' }),
        new Date(value).toLocaleDateString('en-US', { ...options, month: 'short' }),
      );
    }
  }
  assert.equal(dates.formatDate('invalid', { month: 'short' }), 'Invalid Date');
});

test('advanced reporting placeholder is retained as requested', () => {
  assert.ok(overview.includes('Advanced reporting coming soon...'));
  assert.ok(overview.includes('Individual product performance and customer segments.'));
});
