import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const localRequire = createRequire(import.meta.url);
const filename = new URL('../app/components/ui/mobile-form-actions.tsx', import.meta.url);

function harness() {
  let headerVisible = true;
  let sidebarOpen = false;
  let observed;
  let options;
  let observeCallback;
  let disconnected = false;
  let cleanup;
  let effectMounted = false;
  let markup;
  let buttons;
  let saved = 0;
  let discarded = 0;
  let backRequests = 0;
  const root = {};
  const props = {
    actionsRef: { current: { closest: () => root } },
    isDirty: false,
    isSubmitting: false,
    isBlocked: false,
    saveLabel: 'Update Product',
    onSave: () => {
      saved++;
    },
    onDiscard: () => {
      discarded++;
    },
    onBack: () => {
      backRequests++;
    },
  };
  class Observer {
    constructor(callback, config) {
      observeCallback = callback;
      options = config;
    }
    observe(target) {
      observed = target;
    }
    disconnect() {
      disconnected = true;
    }
  }
  const loaded = { exports: {} };
  const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const requireSource = (name) => {
    if (name === 'react')
      return {
        useState: () => [
          headerVisible,
          (value) => {
            headerVisible = value;
          },
        ],
        useEffect: (callback) => {
          if (!effectMounted) {
            effectMounted = true;
            cleanup = callback();
          }
        },
      };
    if (name === '@/app/hooks/use-form-actions-blocked')
      return { useFormActionsBlocked: () => sidebarOpen };
    if (name.includes('store/sidebar')) return { isSidebarMobileOpenAtom: {} };
    if (name === '@repo/ui/lib/utils')
      return { cn: (...values) => values.filter(Boolean).join(' ') };
    if (name === '@repo/ui/button')
      return {
        Button: (button) => {
          buttons.push(button);
          return React.createElement('button', { disabled: button.disabled }, button.children);
        },
      };
    if (name === 'radix-ui') return { Portal: { Root: (part) => part.children } };
    return localRequire(name);
  };
  new Function('require', 'module', 'exports', 'IntersectionObserver', output)(
    requireSource,
    loaded,
    loaded.exports,
    Observer,
  );
  const render = () => {
    buttons = [];
    markup = renderToStaticMarkup(React.createElement(loaded.exports.MobileFormActions, props));
  };
  render();
  return {
    update: (changes) => {
      Object.assign(props, changes);
      render();
    },
    header: (visible) => {
      observeCallback([{ isIntersecting: visible }]);
      render();
    },
    sidebar: (open) => {
      sidebarOpen = open;
      render();
    },
    back: () => buttons[0].onClick(),
    save: () => buttons[2].onClick(),
    discard: () => buttons[1].onClick(),
    unmount: () => cleanup(),
    get visible() {
      return markup.includes('aria-hidden="false"');
    },
    get disabled() {
      return buttons.map((button) => button.disabled);
    },
    get saved() {
      return saved;
    },
    get discarded() {
      return discarded;
    },
    get backRequests() {
      return backRequests;
    },
    get observerTarget() {
      return observed;
    },
    get scrollRoot() {
      return options.root;
    },
    get expectedTarget() {
      return props.actionsRef.current;
    },
    get expectedRoot() {
      return root;
    },
    get disconnected() {
      return disconnected;
    },
  };
}

test('clean form keeps Back and Save enabled while Discard is disabled', () => {
  const view = harness();
  view.header(false);
  assert.equal(view.visible, true);
  assert.deepEqual(view.disabled, [false, true, false]);
});

test('dirty form shows the bar only while its original actions are out of view', () => {
  const view = harness();
  view.update({ isDirty: true });
  assert.equal(view.visible, false);
  view.header(false);
  assert.equal(view.visible, true);
  view.header(true);
  assert.equal(view.visible, false);
});

test('sidebar and nested dialogs temporarily hide the bar without clearing changes', () => {
  const view = harness();
  view.update({ isDirty: true });
  view.header(false);
  view.sidebar(true);
  assert.equal(view.visible, false);
  view.sidebar(false);
  assert.equal(view.visible, true);
  view.update({ isBlocked: true });
  assert.equal(view.visible, false);
  view.update({ isBlocked: false });
  assert.equal(view.visible, true);
});

test('reset keeps Back available; saving disables all actions', () => {
  const view = harness();
  view.header(false);
  view.update({ isDirty: true });
  view.save();
  view.discard();
  assert.equal(view.saved, 1);
  assert.equal(view.discarded, 1);
  view.update({ isSubmitting: true });
  assert.equal(view.visible, true);
  assert.deepEqual(view.disabled, [true, true, true]);
  view.update({ isDirty: false, isSubmitting: false });
  assert.equal(view.visible, true);
  assert.deepEqual(view.disabled, [false, true, false]);
});

test('Back requests navigation separately without saving or resetting product edits', () => {
  const view = harness();
  view.update({ isDirty: true });
  view.header(false);
  view.back();
  assert.equal(view.backRequests, 1);
  assert.equal(view.saved, 0);
  assert.equal(view.discarded, 0);
});

test('visibility tracks the actual scroll container and disconnects the observer on unmount', () => {
  const view = harness();
  assert.equal(view.observerTarget, view.expectedTarget);
  assert.equal(view.scrollRoot, view.expectedRoot);
  view.unmount();
  assert.equal(view.disconnected, true);
});

test('save availability can use the create form requirements independently of dirty state', () => {
  const view = harness();
  view.header(false);
  view.update({ canSave: true });
  assert.deepEqual(view.disabled, [false, true, false]);
  view.update({ isSubmitting: true });
  assert.deepEqual(view.disabled, [true, true, true]);
});
