# Mobile form actions implementation

Approved scope: keep header actions, show Back / Discard / Save below on mobile after the header leaves view; keep legacy ellipsis source available. Save/Update stays active while idle. Create always validates and focuses the first invalid field. Edit shows `No changes to save` without a write request when unchanged. Discard remains disabled while clean. Discard resets in place after confirmation. Back confirms unsaved edits. Hide floating actions for sidebar/dialogs; reserve safe-area space.

1. Extract shared mobile bar and overlay visibility hook. Preserve the ellipsis variant in a shared component. Test observer visibility, disabled states, callbacks and clean/pending transitions.
2. Apply to Product, Brand, Category, VAT and Coupon. Keep standalone/modal Product behavior distinct. Guard header and floating Back consistently.
3. Move Customer Create, Notification, Shipping Setting and Refund actions to their headers and add the bar. Refund actions require a loaded order and retain existing confirmation flow.
4. Customer Edit: remove global Discard; separate information and password Discard/submit groups. Reset and save only the corresponding form; no floating bar.
5. Shipping: portal active form actions to the page header; preserve modal footers and bind floating actions to active tab/form. Keep existing generated Code behavior.
6. Hide Storefront/Homepage Sections bars when sidebar/dialogs are open. Leave Order Create/Edit and table menus unchanged.
7. Run browser checks with mocked API (no real mutations), admin tests, lint, typecheck, build and stale-path search. Review diff sequentially. Do not commit/push without request.
