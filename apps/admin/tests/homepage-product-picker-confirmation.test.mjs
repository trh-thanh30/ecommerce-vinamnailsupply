import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

function loadTs(filename, resolve) {
  const loadedModule = { exports: {} };
  const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', output)(resolve, loadedModule, loadedModule.exports);
  return loadedModule.exports;
}

const pickerFile = fileURLToPath(
  new URL('../app/views/settings/components/HomepageSectionProductPicker.tsx', import.meta.url),
);
const localRequire = createRequire(pickerFile);
const helperFile = fileURLToPath(
  new URL('../app/views/settings/utils/homepage-product-replacement.ts', import.meta.url),
);
const helper = loadTs(helperFile, localRequire);
const product = (id) => ({ id, name: id, images: [], quantity: 10 });

function setup(currentItems, maxSelections = 2, query = {}) {
  const state = [];
  let cursor = 0;
  const refs = [];
  let refCursor = 0;
  const effectDeps = [];
  const effects = [];
  let effectCursor = 0;
  const changes = [];
  let trackedProducts = [];
  const props = {
    open: true,
    onOpenChange: () => {},
    value: [],
    onChange: (value) => {
      changes.push(value);
      props.value = value;
    },
    persistedPinnedProductIds: [],
    excludedProductIds: [],
    persistedExcludedProductIds: [],
    onExcludedProductIdsChange: () => {},
    currentItems,
    maxSelections,
  };
  const { HomepageSectionProductPicker } = loadTs(pickerFile, (specifier) => {
    if (specifier === 'react')
      return {
        useState: (initial) => {
          const index = cursor++;
          if (!(index in state)) state[index] = initial;
          return [
            state[index],
            (value) => {
              state[index] = value;
            },
          ];
        },
        useMemo: (calculate) => calculate(),
        useRef: (initial) => {
          const index = refCursor++;
          return (refs[index] ??= { current: initial });
        },
        useEffect: (effect, dependencies) => {
          const index = effectCursor++;
          if (
            !effectDeps[index] ||
            dependencies.some((value, i) => value !== effectDeps[index][i])
          ) {
            effects.push(effect);
            effectDeps[index] = dependencies;
          }
        },
      };
    if (specifier.includes('hooks/use-products'))
      return {
        useInfiniteProducts: () => ({ data: { pages: [{ data: [product('new')] }] }, ...query }),
        useProductsByIds: () => ({ data: trackedProducts }),
      };
    if (specifier.includes('use-debounce')) return { useDebounce: (value) => value };
    if (specifier.includes('homepage-product-replacement')) return helper;
    if (specifier === './HomepageSectionProductCard')
      return { HomepageSectionProductCard: 'ProductCard' };
    if (specifier.startsWith('@repo/ui/')) return new Proxy({}, { get: (_, key) => key });
    return localRequire(specifier);
  });
  const render = () => {
    cursor = 0;
    refCursor = 0;
    effectCursor = 0;
    return HomepageSectionProductPicker(props);
  };
  const find = (type, predicate = () => true) => {
    function visit(node) {
      if (!node || typeof node !== 'object') return undefined;
      if (node.type === type && predicate(node.props)) return node;
      return [node.props?.children].flat(Infinity).map(visit).find(Boolean);
    }
    return visit(render());
  };
  const cardIds = () => {
    const ids = [];
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      if (node.type === 'ProductCard') ids.push(node.props.product.id);
      [node.props?.children].flat(Infinity).forEach(visit);
    }
    visit(render());
    return ids;
  };
  return {
    props,
    changes,
    find,
    cardIds,
    flushEffects: () => {
      effects.splice(0).forEach((effect) => effect());
    },
    setTrackedProducts: (products) => {
      trackedProducts = products;
    },
  };
}

test('replacement requires confirmation; cancel leaves draft untouched and confirm pins once', () => {
  const harness = setup(['a', 'b'].map((id) => ({ product: product(id), origin: 'ALGORITHM' })));
  const add = () =>
    harness.find('ProductCard', ({ product }) => product.id === 'new').props.onAction();
  add();
  assert.equal(harness.find('AlertDialog').props.open, true);
  assert.deepEqual(harness.changes, []);
  harness.find('AlertDialog').props.onOpenChange(false);
  assert.deepEqual(harness.changes, []);
  assert.equal(harness.find('AlertDialog').props.open, false);
  add();
  harness.find('AlertDialogAction').props.onClick();
  assert.deepEqual(harness.changes, [['new']]);
  assert.equal(harness.find('AlertDialog').props.open, false);
});

test('load-more observer attaches when dialog portal mounts after cached query effects', () => {
  const originalObserver = globalThis.IntersectionObserver;
  let callback;
  let observed;
  let observerRoot;
  let calls = 0;
  globalThis.IntersectionObserver = class {
    constructor(onIntersect, options) {
      callback = onIntersect;
      observerRoot = options.root;
    }
    observe(target) {
      observed = target;
    }
    disconnect() {}
  };
  try {
    const harness = setup([], 20, {
      hasNextPage: true,
      isFetchingNextPage: false,
      fetchNextPage: () => {
        calls++;
      },
    });
    const scroll = harness.find('div', (props) =>
      props.className?.includes('min-h-0 flex-1 overflow-y-auto'),
    );
    const sentinel = harness.find('div', (props) => props.className?.includes('min-h-16'));
    harness.flushEffects();
    assert.equal(observed, undefined, 'portal elements are not mounted during the initial effect');
    const root = {},
      target = {};
    const attach = (ref, element) =>
      typeof ref === 'function' ? ref(element) : (ref.current = element);
    attach(scroll.props.ref, root);
    attach(sentinel.props.ref, target);
    harness.find('Dialog');
    harness.flushEffects();
    assert.equal(observed, target, 'observer must attach after the portal creates its elements');
    assert.equal(observerRoot, root);
    callback([{ isIntersecting: true }]);
    assert.equal(calls, 1);
  } finally {
    globalThis.IntersectionObserver = originalObserver;
  }
});

test('pinning an existing automatic product and adding with space skip confirmation', () => {
  const full = setup(['a', 'b'].map((id) => ({ product: product(id), origin: 'ALGORITHM' })));
  full.find('ProductCard', ({ product }) => product.id === 'a').props.onAction();
  assert.deepEqual(full.changes, [['a']]);
  assert.equal(
    full.find('ProductCard', ({ product }) => product.id === 'a').props.actionLabel,
    'Undo addition',
  );
  assert.equal(full.find('AlertDialog').props.open, false);
  const underfilled = setup([{ product: product('a'), origin: 'CATEGORY' }]);
  underfilled.find('ProductCard', ({ product }) => product.id === 'new').props.onAction();
  assert.deepEqual(underfilled.changes, [['new']]);
  assert.equal(underfilled.find('AlertDialog').props.open, false);
});

test('product picker passes the active section metric to cards', () => {
  const harness = setup([{ product: product('a'), origin: 'ALGORITHM' }]);
  harness.props.metric = 'MOST_VIEWED';
  assert.equal(
    harness.find('ProductCard', ({ product }) => product.id === 'a').props.metric,
    'MOST_VIEWED',
  );
});

test('search shows only matching API results while retaining selected products', () => {
  const query = { data: { pages: [{ data: [{ ...product('match'), name: 'Nail Pro' }] }] } };
  const harness = setup([{ product: product('pinned'), origin: 'PINNED' }], 20, query);
  harness.props.value = ['pinned'];
  harness.setTrackedProducts([product('pinned')]);
  harness.find('Input').props.onChange({ target: { value: 'nail pro' } });
  assert.deepEqual(harness.cardIds(), ['match']);
  assert.deepEqual(harness.props.value, ['pinned']);
  query.data = { pages: [{ data: [] }] };
  assert.deepEqual(
    harness.cardIds(),
    [],
    'nonmatching pinned products must not hide empty results',
  );
  harness.find('Input').props.onChange({ target: { value: '' } });
  assert.deepEqual(harness.cardIds(), ['pinned']);
});

test('pinning and unpinning keep browsing cards in place before and after fetching selected products', () => {
  const harness = setup(['a', 'b'].map((id) => ({ product: product(id), origin: 'ALGORITHM' })));
  const before = harness.cardIds();
  harness.find('ProductCard', ({ product }) => product.id === 'b').props.onAction();
  assert.deepEqual(
    harness.cardIds(),
    before,
    'card must not disappear while its selected data loads',
  );
  harness.setTrackedProducts([product('b')]);
  assert.deepEqual(harness.cardIds(), before, 'selected card must not jump to the first position');
  harness.find('ProductCard', ({ product }) => product.id === 'b').props.onAction();
  assert.deepEqual(harness.cardIds(), before, 'undoing the pin must retain the browsing order');
});
