# Unified unsaved navigation protection

Approved: merge useUnsavedChangesWarning and useFormBack; keep useFormSave separate. Use a single app dialog for Back and same-window links/sidebar. Use native beforeunload for reload/closing documents. Protect same-document Back/Forward without sentinel history entries.

1. Add a testable navigation service: maintain entry indices while preserving Next history state, restore the source entry before prompting on history traversal, replay only after confirmation; ignore modifiers, downloads and hash-only links.
2. Add one provider/dialog and a useUnsavedChangesGuard registration hook. Aggregate dirty/busy state across independent forms and clean up registrations/listeners.
3. Migrate all old hook users, Product custom Back logic and settings forms. Sidebar closes only when navigation proceeds. Successful form saves continue their existing navigation; reset/clean forms do not prompt.
4. Tests: app Back, internal/external links, native reload, Back/Forward cancel/confirm and multi-entry traversal; multiple forms; modifier/download exceptions; listener cleanup and no duplicate history entries. Browser checks use mocked API only.
5. Search monorepo for stale paths; run admin tests, lint, types and isolated production build. No commit/push without request. Order Create/Edit state management remains deferred as previously agreed.

Browser boundary: app Back and sidebar use the shared dialog. Native browser Back/Forward, reload and tab closing are protected only where the browser permits; iPhone Safari is not guaranteed. No draft persistence or forced history trapping.
