import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path, mocks, globals = {}) {
  const loaded = { exports: {} };
  const output = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', ...Object.keys(globals), output)(
    (name) => mocks[name] ?? require(name),
    loaded,
    loaded.exports,
    ...Object.values(globals),
  );
  return loaded.exports;
}

test('unified hook registers dirty/busy state, delegates Back and unregisters on cleanup', () => {
  const registrations = new Map();
  const navigations = [];
  let cleanup;
  const { useUnsavedChangesGuard } = load('../app/hooks/use-unsaved-changes-guard.ts', {
    react: {
      useId: () => 'form-1',
      useEffect: (callback) => {
        cleanup = callback();
      },
      useContext: () => ({
        register: (id, state) => {
          registrations.set(id, state);
          return () => registrations.delete(id);
        },
        navigateTo: (href) => navigations.push(href),
      }),
    },
    '@/app/components/layout/unsaved-changes-provider': { UnsavedChangesContext: {} },
  });
  const guard = useUnsavedChangesGuard({ backHref: '/brands', isDirty: true, isSubmitting: false });
  assert.deepEqual(registrations.get('form-1'), { isDirty: true, isSubmitting: false });
  guard.requestBack();
  assert.deepEqual(navigations, ['/brands']);
  cleanup();
  assert.equal(registrations.size, 0);
});

test('overlay visibility follows sidebar, open dialogs and dialog closure; observer disconnects', () => {
  let dialog = false;
  let state = false;
  let sidebar = false;
  let update;
  let cleanup;
  let mounted = false;
  let disconnected = false;
  const { useFormActionsBlocked } = load(
    '../app/hooks/use-form-actions-blocked.ts',
    {
      react: {
        useState: () => [
          state,
          (value) => {
            state = value;
          },
        ],
        useEffect: (callback) => {
          if (!mounted) {
            mounted = true;
            cleanup = callback();
          }
        },
      },
      jotai: { useAtomValue: () => sidebar },
      '@/app/store/sidebar': { isSidebarMobileOpenAtom: {} },
    },
    {
      document: { body: {}, querySelector: () => (dialog ? {} : null) },
      MutationObserver: class {
        constructor(callback) {
          update = callback;
        }
        observe() {}
        disconnect() {
          disconnected = true;
        }
      },
    },
  );
  assert.equal(useFormActionsBlocked(), false);
  dialog = true;
  update();
  assert.equal(useFormActionsBlocked(), true);
  dialog = false;
  update();
  assert.equal(useFormActionsBlocked(), false);
  sidebar = true;
  assert.equal(useFormActionsBlocked(), true);
  sidebar = false;
  assert.equal(useFormActionsBlocked(), false);
  cleanup();
  assert.equal(disconnected, true);
});
