# Thermal Invoice 80mm Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dedicated 80mm thermal invoice PDF flow that keeps the existing A4 invoice unchanged and renders the full receipt as one continuous roll.

**Architecture:** Keep the existing invoice data and A4 template path. Add an explicit render format (`A4` or `THERMAL_80`) at the invoice renderer boundary, use the existing receipt template with thermal-specific CSS/layout, and pass the format through the API endpoint and frontend print hook. The thermal renderer will use an 80mm page width with a dynamically calculated height so totals are not pushed to a second page.

**Tech Stack:** NestJS, TypeScript, Puppeteer/Puppeteer Core, Node HTTP PDF renderer, React hook, Node test runner, pnpm workspace.

## Global Constraints

- Existing A4 invoice output must remain unchanged when no format is specified.
- Thermal output targets an 80mm roll; the printable area is treated as narrower than the physical roll.
- The first thermal implementation must not add 58mm support.
- Invoice authorization and PDF data must continue to use the existing API endpoints and authenticated `http` client.
- Thermal output must be tested with short and long item lists, including totals after the final item.

---

### Task 1: Define the invoice render format contract

**Files:**

- Modify: `apps/api/src/module/order/invoice/types/invoice.types.ts`
- Modify: `apps/api/src/module/order/invoice/invoice-pdf-renderer.service.ts`
- Test: `apps/api/src/module/order/invoice/invoice-pdf-renderer.service.spec.ts`

**Interfaces:**

- Produce `InvoicePdfFormat = 'A4' | 'THERMAL_80'`.
- Update `createHtmlPdf(html: string, format?: InvoicePdfFormat): Promise<Buffer>`.
- Default `format` to `'A4'` so all existing callers retain current behavior.

- [ ] **Step 1: Write the failing test**

Add tests that call `createHtmlPdf` with a mocked renderer response and assert the JSON body contains `format: 'THERMAL_80'`; add a second test asserting omitted format sends `format: 'A4'`.

- [ ] **Step 2: Run the focused test**

Run:

```bash
pnpm --filter @repo/api test -- invoice-pdf-renderer.service.spec.ts
```

Expected: FAIL because `createHtmlPdf` does not yet accept or forward a format.

- [ ] **Step 3: Implement the format contract**

Add the union type and pass the renderer request as:

```ts
body: JSON.stringify({ html, format: format ?? 'A4' });
```

For the local Puppeteer fallback, use A4 settings for `A4` and delegate thermal page sizing to a helper that calculates a single 80mm page from the rendered document height.

- [ ] **Step 4: Run the focused test**

Run the same command. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/module/order/invoice/types/invoice.types.ts apps/api/src/module/order/invoice/invoice-pdf-renderer.service.ts apps/api/src/module/order/invoice/tests/invoice-pdf-renderer.service.spec.ts
git commit -m "feat: add invoice PDF render formats"
```

### Task 2: Add thermal sizing to the standalone PDF renderer

**Files:**

- Modify: `packages/api-pdf-renderer/server.mjs`
- Test: `packages/api-pdf-renderer/test/server.test.mjs` (create if the package has no test directory)

**Interfaces:**

- `/render` accepts `{ html: string, format?: 'A4' | 'THERMAL_80' }`.
- Missing or unknown format behaves as `A4`.
- `THERMAL_80` produces a PDF with 80mm page width and one dynamic-height page.

- [ ] **Step 1: Write the failing test**

Add a request-level test that posts `{ html: '<main>short receipt</main>', format: 'THERMAL_80' }` and verifies a successful PDF response whose page media box width corresponds to 80mm. Add a test that omits `format` and keeps the A4 response behavior.

- [ ] **Step 2: Run the focused test**

Run:

```bash
pnpm --filter @repo/api-pdf-renderer test
```

Expected: FAIL because the service always calls `page.pdf({ format: 'A4' })`.

- [ ] **Step 3: Implement minimal renderer branching**

Parse the optional format and use separate settings:

```js
const pdfOptions =
  format === 'THERMAL_80'
    ? await buildThermalPdfOptions(page)
    : {
        format: 'A4',
        printBackground: true,
        margin: { top: '18mm', right: '16mm', bottom: '18mm', left: '16mm' },
      };
```

The thermal helper must read the document scroll height after `setContent`, convert the height to a bounded PDF height, set `width: '80mm'`, remove A4 margins, and preserve backgrounds. Do not use a fixed thermal height.

- [ ] **Step 4: Run the focused test**

Run the same command. Expected: PASS for both formats.

- [ ] **Step 5: Commit**

```bash
git add packages/api-pdf-renderer/server.mjs packages/api-pdf-renderer/test/server.test.mjs
git commit -m "feat: support 80mm thermal PDF rendering"
```

### Task 3: Add thermal invoice HTML layout without changing A4

**Files:**

- Modify: `apps/api/src/module/order/invoice/types/invoice.types.ts`
- Modify: `apps/api/src/module/order/invoice/templates/receipt-invoice.template.ts`
- Test: `apps/api/src/module/order/tests/pro-forma-invoice.template.spec.ts` or a new focused receipt template spec

**Interfaces:**

- `InvoiceRenderContext` receives `format?: InvoicePdfFormat`.
- `ReceiptInvoiceTemplate.renderHtml` renders A4 CSS when `format` is absent or `A4`, and thermal CSS when `format` is `THERMAL_80`.
- Thermal CSS uses `@page { size: 80mm auto; margin: 0; }`, a content width below 80mm, compact typography, and `break-inside: avoid` for totals.

- [ ] **Step 1: Write the failing template tests**

Assert that the default render contains `@page { size: A4` and does not contain thermal width rules. Assert that `format: 'THERMAL_80'` contains `80mm`, compact receipt styling, and the totals block after the items.

- [ ] **Step 2: Run the focused tests**

Run:

```bash
pnpm --filter @repo/api test -- pro-forma-invoice.template.spec.ts
```

Expected: FAIL for the thermal assertions.

- [ ] **Step 3: Implement the thermal presentation**

Keep the current invoice data, labels, totals, payment summary, and footer. Add only a format-based CSS/layout branch. Avoid large logo/title spacing and wide multi-column table cells in the thermal branch. Keep each item row and the totals block together where possible.

- [ ] **Step 4: Run the focused tests**

Expected: PASS, with the existing A4 assertions still passing.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/module/order/invoice/types/invoice.types.ts apps/api/src/module/order/invoice/templates/receipt-invoice.template.ts apps/api/src/module/order/tests/pro-forma-invoice.template.spec.ts
git commit -m "feat: add 80mm thermal receipt layout"
```

### Task 4: Pass format through invoice generation and API endpoints

**Files:**

- Modify: `apps/api/src/module/order/services/order-invoice.service.ts`
- Modify: `apps/api/src/module/order/controllers/order.controller.ts`
- Modify: `apps/api/src/module/order/controllers/order-admin.controller.ts`
- Test: `apps/api/src/module/order/tests/order-invoice.service.spec.ts`

**Interfaces:**

- Add an optional validated `format?: InvoicePdfFormat` query parameter to customer and admin PDF endpoints.
- Pass the format from controller to `generateCustomerInvoicePdf`, `generateAdminInvoicePdf`, and the final template/render call.
- Default missing/invalid format to `A4`; do not weaken existing auth, role, customer ownership, or invoice lifecycle checks.

- [ ] **Step 1: Write failing service/controller tests**

Add a test that requests `format=THERMAL_80` and verifies the renderer receives a context with `format: 'THERMAL_80'`. Add a test that invalid format is rejected with a 400 response or normalized to A4 according to the existing DTO/query validation convention.

- [ ] **Step 2: Run focused tests**

```bash
pnpm --filter @repo/api test -- order-invoice.service.spec.ts
```

Expected: FAIL because invoice generation currently has no format parameter.

- [ ] **Step 3: Implement the pass-through**

Validate the query at the controller boundary, pass the enum through the service, and call the renderer with the same format. Preserve the existing PDF response headers until the separate inline/attachment decision is made.

- [ ] **Step 4: Run focused tests**

Expected: PASS with existing authorization tests unchanged.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/module/order/services/order-invoice.service.ts apps/api/src/module/order/controllers/order.controller.ts apps/api/src/module/order/controllers/order-admin.controller.ts apps/api/src/module/order/tests/order-invoice.service.spec.ts
git commit -m "feat: expose thermal invoice format in API"
```

### Task 5: Add frontend format selection and mobile-compatible URL handling

**Files:**

- Modify: `packages/shared/src/hooks/use-print-invoice.ts`
- Modify: `apps/admin/app/features/orders/api/order.api.ts` if the admin invoice action owns the request options
- Test: `packages/shared/src/hooks/use-print-invoice.test.mjs`

**Interfaces:**

- Extend the print input with `format?: 'A4' | 'THERMAL_80'`.
- Default to `A4` to preserve existing callers.
- Add the query parameter only when `format === 'THERMAL_80'`.
- Keep the current mobile behavior: fetch the authorized Blob, open it in a new tab, and let Android/iOS native PDF viewers handle printing.

- [ ] **Step 1: Write failing hook/URL tests**

Test that default input creates the existing A4 endpoint and thermal input appends `format=THERMAL_80` without losing the encoded order code or admin/customer route.

- [ ] **Step 2: Run focused tests**

```bash
node --experimental-strip-types --test packages/shared/src/hooks/use-print-invoice.test.mjs
```

Expected: FAIL for the thermal URL assertion.

- [ ] **Step 3: Implement format propagation**

Add the optional input field and append the encoded query parameter in `buildInvoiceEndpoint`. Keep the current mobile detection and Blob handling unchanged.

- [ ] **Step 4: Run focused tests and type-check**

```bash
node --experimental-strip-types --test packages/shared/src/hooks/use-print-invoice.test.mjs
pnpm --filter @repo/shared run check-types
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/shared/src/hooks/use-print-invoice.ts packages/shared/src/hooks/use-print-invoice.test.mjs apps/admin/app/features/orders/api/order.api.ts
git commit -m "feat: allow thermal invoice printing from frontend"
```

### Task 6: Wire the 80mm option into the order UI and verify real PDF output

**Files:**

- Modify: `apps/main/app/views/profile/components/OrderDetailView.tsx`
- Modify: `apps/admin/app/features/orders/detail/use-order-detail-actions.ts`
- Modify: `apps/admin/app/views/orders/components/OrderTableActionMenu.tsx`
- Test: the corresponding existing order detail/action tests, or add focused tests beside each component when no test exists
- No production API/auth changes outside the files listed above

- [ ] **Step 1: Add the UI choice**

Expose `A4 Invoice` and `Thermal 80mm` in the existing invoice action surfaces in `OrderDetailView`, `use-order-detail-actions`, and `OrderTableActionMenu`. Pass the selected value to `printInvoice({ orderCode, invoiceNumber, scope, format })`. Keep A4 as the default and preserve the current admin/customer authorization and disabled states.

- [ ] **Step 2: Test the UI behavior**

Assert that selecting Thermal 80mm calls the hook with `format: 'THERMAL_80'`, while the existing action still calls it with A4/default.

- [ ] **Step 3: Run project checks**

```bash
pnpm --filter @repo/shared run check-types
pnpm --filter @repo/main run check-types
pnpm --filter @repo/admin run check-types
pnpm --filter @repo/api run test -- order-invoice.service.spec.ts
node --experimental-strip-types --test packages/shared/src/hooks/use-print-invoice.test.mjs
```

- [ ] **Step 4: Verify generated PDFs manually**

Generate one A4 invoice with 18+ items and one Thermal 80mm invoice with the same data. Confirm:

```text
A4: existing page count/layout remains unchanged.
Thermal 80mm: one continuous page/roll, totals immediately follow the final item, no second page.
```

Print the thermal PDF using the actual 80mm printer driver with scale set to 100%/actual size and browser headers/footers disabled.

- [ ] **Step 5: Final validation**

Run `git diff --check`, inspect the generated PDF page count, confirm no conflict markers, and review the final diff for unrelated changes before committing the UI wiring.
