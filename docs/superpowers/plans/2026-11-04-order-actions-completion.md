# Order actions completion implementation plan

**Goal:** Finish the approved Back / Discard / Save behavior for Order Create/Edit and unchanged-save protection for Edit Variant.

**Architecture:** Keep shared navigation and save hooks. The neutral order state owns an immutable initial snapshot, dirty comparison and reset. Edit also resets its reason/preview. Keep existing order preview/confirmation and permissions. Add header Discard and the existing mobile action bar, retain Pro forma preview, remove the duplicate bottom submit.

**Constraints:** No draft persistence, Safari reload changes or subagents. Commits require an explicit user request. Follow source organization; UTF-8/LF files.

- [x] Add behavioral regressions for order dirty/reset, async quote reset safety, pristine Edit submit, Create validation and Variant mode.
- [x] Implement snapshot/reset with stale customer/shipping requests ignored after reset; exclude search and transient display metadata from dirty state.
- [x] Wire order header and mobile actions to shared guard; preserve confirmation and independent Pro forma preview.
- [x] Apply useFormSave to Variant with explicit create/edit mode.
- [x] Run admin tests, lint, types, isolated build and browser checks with mocked writes.

## Verification

- 245 admin tests pass, including six order regressions and one separate Variant regression.
- Admin lint, typecheck and production build pass. Build ran from a temporary app copy to keep the active development server available.
- Chromium with mocked API responses: pristine Create validates; valid Create sends one mocked write; pristine Edit calls neither preview nor shipping quote; Discard restores saved order and audit reason; changed Edit retains preview/confirmation and sends one update after approval; navigation cancellation retains form; mobile bar hides for sidebar/dialog and fits at 320px; pristine Variant Edit stays open with no-change toast, changed Save succeeds.
- Desktop/mobile screenshots inspected. No real API writes, commits or pushes.
