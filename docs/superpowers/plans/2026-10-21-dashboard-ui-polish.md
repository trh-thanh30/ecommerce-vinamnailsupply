# Dashboard UI Polish Implementation Plan

> For agentic workers: implement the user-approved design in small verified tasks. No stage, commit, stash restoration, new dependencies, or backend changes.

**Goal:** Make Dashboard compact and consistent with the existing flat admin UI while preserving queries and interactions.

**Architecture:** Edit the existing six Overview components. Consume existing `formatCurrency`, `formatDate`, and Order status config; do not revive the stashed cross-feature refactor. Keep monthly KPI queries separate from chart range queries and explicitly label each scope.

**Tech Stack:** Next.js, React, Tailwind CSS 4, Recharts, Node source-contract tests.

## Approved design and constraints

- Compact KPI cards; standalone icons; plain colored trend text; 1/2/4 responsive columns.
- Correct GBP formatting everywhere in Dashboard, including chart ticks/tooltips and recent orders.
- Financial header has one padding layer, including `md:p-0` override of CardHeader defaults.
- Metric selectors are compact buttons with `aria-pressed`, visible keyboard focus, no colored tile borders or repeated totals.
- Keep one selected-metric total labelled `Selected range`, because custom chart dates can differ from monthly KPI totals.
- Desktop Low Stock remains the same height as the neighboring chart. Its empty message sits near the top, not vertically centered. Mobile height follows content. Keep `useLowStock(5)` and Inventory link; no artificial scrolling for a five-item preview.
- Recent Orders and Top Products keep desktop tables and existing links/sorting. Make mobile details readable and consistent; retain product images.
- Preserve API parameters, backend queries, chart series/colors, range/reset controls, monthly query, loading skeletons, and data limits.

## Task 1: Lock layout and data contracts

Files: create `apps/admin/tests/dashboard-ui.test.mjs`.

- [x] Add tests for shared money formatting, chart compact selector semantics, single padding layer, clear date scopes, desktop equal heights, top-aligned Low Stock empty state, unchanged five-item requests, mobile labels, desktop tables, links and sorting.
- [x] Run `node --test tests/dashboard-ui.test.mjs` from `apps/admin`; observe expected failures before implementation.

## Task 2: KPI and Financial Overview

Files: `apps/admin/app/views/overview/OverviewView.tsx`, `components/StatsCards.tsx`, `components/RevenueChart.tsx`.

- [x] Label KPI scope `This month`; keep `useDashboardStats('month')`.
- [x] Use `formatCurrency(stat.value)` for Revenue and explicit `en-GB` for counts. Replace icon backgrounds and pill trends with flat content.
- [x] Override CardHeader padding with `p-0 md:p-0`; make filter controls responsive without fixed oversized width.
- [x] Render metric buttons with `type="button"`, `aria-pressed={isActive}`, icons/labels only; retain `setActiveChart(chart)`.
- [x] Show `totals[activeChart]` once as the selected-range total; use shared GBP formatter for value/ticks/tooltip.

## Task 3: Dashboard preview panels

Files: `components/LowStockAlerts.tsx`, `components/RecentOrders.tsx`, `components/TopSellingProducts.tsx`.

- [x] Match panel borders/headers; account for responsive CardHeader defaults.
- [x] Keep desktop paired heights; remove `h-full` only from Low Stock empty-state container, not its Card.
- [x] Show flat Low Stock and Recent Order mobile labels; keep stock status, amounts, dates and actions.
- [x] Reuse the existing order status config; no new local status map. Recent Order amounts use `formatCurrency` in both layouts; dates use existing `formatDate`.
- [x] Retain Top Products image, rank, sales/revenue, tabs, and desktop table. Keep mobile fields readable without unnecessary card nesting.

## Task 4: Verification and handoff

- [x] Run the Dashboard regression tests, full admin test suite, ESLint on changed TSX, TypeScript, and `git diff --check`.
- [x] Review the diff for API changes and stash state. Do not alter backend or shared helpers.
- [x] Report exact test results and any unperformed browser checks. Leave all changes unstaged/uncommitted for the user to try.

## Verification

- Dashboard regression test red run: six expected failures before implementation; seven tests passed after implementation.
- Added a failing regression test for the tablet metric-selector breakpoint, then changed four columns to begin at `lg` instead of `sm`. Narrow tablet panels keep two columns.
- Full admin suite after the responsive correction: 99 passed, 0 failed.
- ESLint on the six modified TSX files with `--max-warnings 0`: exit 0.
- `pnpm exec tsc --noEmit --incremental false` in `apps/admin`: exit 0.
- `git diff --check`: clean; no staged files; all three stashes unchanged.
- Browser layout/interaction checks not run: Playwright/Puppeteer are not installed in this workspace. No visual verification claim.

## Approved mobile follow-up

- Below 640px: metric buttons form a single horizontally scrollable row. Tablet retains the two-column selector and desktop retains four columns.
- Mobile chart height is 190px instead of 240px; height from `sm` remains 320px.
- Mobile Y-axis width is 40px for counts and 64px for Revenue. Non-mobile width remains 76px. Mobile uses three Y-axis ticks, increased X-axis label spacing, and tighter chart margins.
- Mobile metric name and selected total sit together; the selected-range qualifier remains available to assistive technology and visible at larger breakpoints.
- A local `useSyncExternalStore` media subscription follows the 640px breakpoint, returns a server-safe snapshot, and removes its listener on cleanup. No new global media hook or dependencies introduced.
- Tests: new mobile source contracts initially failed, then passed; runtime test covers viewport snapshots, change notification, and listener cleanup. Full admin suite after this follow-up: 103 passed, 0 failed. RevenueChart ESLint passes. Browser rendering remains unverified.

## Approved preview-table follow-up

- Recent Orders: shared local status renderer for desktop/mobile consumes the existing order config and displays a colored dot plus text, with neutral fallback for unknown statuses. Removed desktop badge pills and order-code letter spacing; amounts use ordinary font with tabular numbers.
- Recent Order dates use `formatDate(order.date, { showTime: true, month: 'short' })`. The only shared utility change is an optional `month: 'long' | 'short'` argument; default long format and London timezone remain unchanged. Runtime tests cover default compatibility, compact month output, timezone, and invalid input. This is not restoration of the stashed refactor.
- Top Products: removed background circles around ranks, kept `object-contain` on all image sizes, aligned numeric typography, and flattened Revenue/Sales controls without changing tab behavior.
- Kept desktop tables, mobile cards, five-item limits, queries, sort callbacks, links, and equal desktop card heights.
- User explicitly requested retaining `Advanced reporting coming soon...`; it remains unchanged and is protected by a regression assertion.
- Four expected pre-implementation failures became passing tests. Full admin suite after this follow-up: 107 passed, 0 failed. Shared TypeScript check passes; no packages or test scripts changed. Browser rendering remains unverified.
