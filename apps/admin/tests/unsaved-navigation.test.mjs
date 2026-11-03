import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

function harness() {
  const loaded = { exports: {} };
  const output = ts.transpileModule(
    readFileSync(new URL('../app/services/unsaved-navigation.service.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS } },
  ).outputText;
  new Function('module', 'exports', output)(loaded, loaded.exports);
  const listeners = { window: new Map(), document: new Map() };
  function target(kind) {
    return {
      addEventListener(name, callback) {
        listeners[kind].set(name, callback);
      },
      removeEventListener(name, callback) {
        if (listeners[kind].get(name) === callback) listeners[kind].delete(name);
      },
    };
  }
  const entries = [{ url: 'https://admin.test/brands', state: { __NA: true, tree: 'preserved' } }];
  let position = 0;
  let dirty = false;
  let busy = false;
  const blocked = [];
  const committed = [];
  const assigned = [];
  const location = { href: entries[0].url, assign: (href) => assigned.push(href) };
  const win = { ...target('window'), location };
  const doc = target('document');
  const history = {
    get state() {
      return entries[position].state;
    },
    pushState(state, _unused, url) {
      entries.splice(position + 1);
      entries.push({ state, url: new URL(url ?? location.href, location.href).href });
      position++;
      location.href = entries[position].url;
    },
    replaceState(state, _unused, url) {
      entries[position] = { state, url: new URL(url ?? location.href, location.href).href };
      location.href = entries[position].url;
    },
    go(delta) {
      if (!entries[position + delta]) return;
      position += delta;
      location.href = entries[position].url;
      let stopped = false;
      listeners.window.get('popstate')?.({
        state: history.state,
        stopImmediatePropagation: () => {
          stopped = true;
        },
      });
      if (!stopped) committed.push(location.href);
    },
  };
  win.history = history;
  const service = new loaded.exports.UnsavedNavigationService({
    window: win,
    document: doc,
    isDirty: () => dirty,
    isBusy: () => busy,
    navigate: (href) => history.pushState({ __NA: true }, '', href),
    onBlocked: (action) => blocked.push(action),
  });
  service.start();
  const click = (href, overrides = {}) => {
    const anchor = { href, target: '', hasAttribute: () => false };
    const event = {
      button: 0,
      defaultPrevented: false,
      target: { closest: () => anchor },
      preventDefault() {
        this.defaultPrevented = true;
      },
      stopPropagation() {},
      stopImmediatePropagation() {},
      ...overrides,
    };
    listeners.document.get('click')?.(event);
    return event;
  };
  return {
    service,
    history,
    entries,
    location,
    blocked,
    committed,
    assigned,
    listeners,
    click,
    dirty(value) {
      dirty = value;
      service.refresh();
    },
    busy(value) {
      busy = value;
      service.refresh();
    },
  };
}

test('history tagging preserves Next metadata and creates no sentinel entries', () => {
  const h = harness();
  assert.equal(h.entries.length, 1);
  assert.equal(h.history.state.__NA, true);
  assert.equal(h.history.state.tree, 'preserved');
});

test('Back request runs immediately when clean and waits for one approval when dirty', () => {
  const h = harness();
  h.service.navigateTo('/categories');
  assert.equal(h.location.href, 'https://admin.test/categories');
  h.dirty(true);
  h.service.navigateTo('/products');
  assert.equal(h.blocked.length, 1);
  assert.equal(h.location.href, 'https://admin.test/categories');
  h.blocked.pop()();
  assert.equal(h.location.href, 'https://admin.test/products');
});

test('dirty sidebar link is intercepted before the route can unmount the form', () => {
  const h = harness();
  h.dirty(true);
  assert.equal(h.click('https://admin.test/products').defaultPrevented, true);
  assert.equal(h.location.href, 'https://admin.test/brands');
  h.blocked.pop()();
  assert.equal(h.location.href, 'https://admin.test/products');
});

test('hash links, new-tab modifiers and downloads do not trigger a leave dialog', () => {
  const h = harness();
  h.dirty(true);
  for (const override of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
    { defaultPrevented: true },
  ]) {
    h.click('https://admin.test/products', override);
  }
  h.click('https://admin.test/brands#details');
  h.click('https://admin.test/products', {
    target: {
      closest: () => ({
        href: 'https://admin.test/products',
        target: '_blank',
        hasAttribute: () => false,
      }),
    },
  });
  h.click('https://admin.test/export', {
    target: { closest: () => ({ target: '', hasAttribute: () => true }) },
  });
  assert.equal(h.blocked.length, 0);
});

test('cancelled browser Back restores the source URL before prompting and preserves history length', () => {
  const h = harness();
  h.history.pushState({ __NA: true }, '', '/products/create');
  h.dirty(true);
  h.history.go(-1);
  assert.equal(h.location.href, 'https://admin.test/products/create');
  assert.deepEqual(h.committed, []);
  assert.equal(h.blocked.length, 1);
  assert.equal(h.entries.length, 2);
  h.blocked.length = 0;
  h.history.go(-1);
  assert.equal(h.location.href, 'https://admin.test/products/create');
  assert.equal(h.entries.length, 2);
  h.blocked.pop()();
  assert.deepEqual(h.committed, ['https://admin.test/brands']);
});

test('multi-entry Back and Forward replay the exact requested history destination after approval', () => {
  const h = harness();
  h.history.pushState({ __NA: true }, '', '/categories');
  h.history.pushState({ __NA: true }, '', '/products/create');
  h.dirty(true);
  h.history.go(-2);
  assert.equal(h.location.href, 'https://admin.test/products/create');
  h.blocked.pop()();
  assert.equal(h.location.href, 'https://admin.test/brands');
  h.history.go(2);
  assert.equal(h.location.href, 'https://admin.test/brands');
  h.blocked.pop()();
  assert.equal(h.location.href, 'https://admin.test/products/create');
  assert.equal(h.entries.length, 3);
});

test('pending saves block app navigation and restore browser Back without a dialog', () => {
  const h = harness();
  h.history.pushState({ __NA: true }, '', '/products/create');
  h.busy(true);
  h.service.navigateTo('/brands');
  h.history.go(-1);
  assert.equal(h.location.href, 'https://admin.test/products/create');
  assert.equal(h.blocked.length, 0);
});

test('reload listener exists only while needed and external navigation does not ask twice', () => {
  const h = harness();
  assert.equal(h.listeners.window.has('beforeunload'), false);
  h.dirty(true);
  let prevented = 0;
  h.listeners.window.get('beforeunload')({ preventDefault: () => prevented++ });
  assert.equal(prevented, 1);
  h.click('https://other.test/');
  h.blocked.pop()();
  assert.deepEqual(h.assigned, ['https://other.test/']);
  h.listeners.window.get('beforeunload')({ preventDefault: () => prevented++ });
  assert.equal(prevented, 1);
  h.dirty(false);
  assert.equal(h.listeners.window.has('beforeunload'), false);
});

test('cleanup removes owned listeners', () => {
  const h = harness();
  h.dirty(true);
  h.service.stop();
  assert.equal(h.listeners.window.size, 0);
  assert.equal(h.listeners.document.size, 0);
});
