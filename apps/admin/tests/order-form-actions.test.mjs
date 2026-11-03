import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const base = '../app/features/orders/admin-editor/';
function load(file, mocks) {
  const loaded = { exports: {} };
  const code = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', code)(
    (name) => (name in mocks ? mocks[name] : require(name)),
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}

function hooks() {
  const slots = [];
  let index = 0;
  let effects = [];
  return {
    react: {
      useState(initial) {
        const i = index++;
        if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
        return [
          slots[i],
          (value) => {
            slots[i] = typeof value === 'function' ? value(slots[i]) : value;
          },
        ];
      },
      useRef(initial) {
        const i = index++;
        if (!(i in slots)) slots[i] = { current: initial };
        return slots[i];
      },
      useMemo: (callback) => callback(),
      useEffect: (callback) => {
        effects.push(callback);
      },
    },
    render(callback, runEffects = false) {
      index = 0;
      effects = [];
      const result = callback();
      if (runEffects) effects.forEach((effect) => effect());
      return result;
    },
  };
}

function stateHarness(initial) {
  const runtime = hooks();
  const quotes = [];
  const customerRequests = [];
  const constants = load(base + 'model/constants.ts', { '@repo/shared': {} });
  const mutation = {
    isPending: false,
    mutateAsync: () => new Promise((resolve) => quotes.push(resolve)),
  };
  const { useAdminOrderEditorState } = load(base + 'hooks/use-admin-order-editor-state.ts', {
    react: runtime.react,
    '@repo/shared': { useToast: () => ({ error() {}, success() {} }) },
    '@tanstack/react-query': {
      useQueryClient: () => ({
        fetchQuery: () => new Promise((resolve) => customerRequests.push(resolve)),
      }),
      useQuery: () => ({ isFetching: false }),
    },
    '@/app/features/customers/api/customer.api': {
      customerApi: {},
      customerKeys: { detail: (id) => [id] },
    },
    '@/app/features/orders/hooks/useOrders': {
      useCalculateAdminOrderShipping: () => mutation,
      useAdminOrderCustomerSuggestions: () => ({}),
      useAdminOrderProductSuggestions: () => ({}),
    },
    '@/app/hooks/use-debounce': { useDebounce: (value) => value },
    '../model/constants': constants,
    '../model/schema': {},
    '../utils/price-book': { getPriceBookUnitPrice: (product) => product.unit_price },
    '../utils/utils': {
      buildAdminOrderShippingQuotePayload: () => ({}),
      getMissingShippingAddressFields: () => [],
      createDraftItemKey: () => 'new-key',
    },
    '../utils/address-utils': { selectPreferredCustomerAddress: () => undefined },
  });
  return {
    render: (effects = false) => runtime.render(() => useAdminOrderEditorState(initial), effects),
    quotes,
    customerRequests,
    constants,
  };
}

test('order dirty state ignores searches and returns clean after restoring fields/items/price book', () => {
  const h = stateHarness();
  let state = h.render();
  assert.equal(state.isDirty, false);
  state.setCustomerQuery('search only');
  state.setProductQuery('search only');
  assert.equal(h.render().isDirty, false);
  state.setFormValue('note', 'changed');
  assert.equal(h.render().isDirty, true);
  h.render().setFormValue('note', '');
  assert.equal(h.render().isDirty, false);
  state.changePriceBook('NORMAL');
  assert.equal(h.render().isDirty, true);
  h.render().changePriceBook('WHOLESALE');
  state.addProduct({ product_id: 'p1', unit_price: 10 });
  assert.equal(h.render().isDirty, true);
  h.render().removeItem('new-key');
  assert.equal(h.render().isDirty, false);
});

test('Discard restores loaded order, clears errors/searches and remains clean without auto-requoting', () => {
  const constants = stateHarness().constants;
  const initial = {
    form: {
      ...constants.BLANK_ADMIN_ORDER_FORM,
      customer_id: 'c1',
      note: 'saved',
      shipping_fee: 9,
    },
    items: [{ key: 'i1', product_id: 'p1', quantity: 2, unit_price: 10 }],
    priceBook: 'WHOLESALE',
  };
  const h = stateHarness(initial);
  let state = h.render(true);
  assert.equal(h.quotes.length, 0, 'opening Edit must retain its saved shipping fee');
  state.setFormValue('note', 'changed');
  state.updateItem('i1', { quantity: 5 });
  state.setErrors({ note: 'invalid' });
  state.setProductQuery('search');
  state = h.render();
  assert.equal(state.isDirty, true);
  state.discardChanges();
  state = h.render(true);
  assert.deepEqual(state.form, initial.form);
  assert.deepEqual(state.items, initial.items);
  assert.equal(state.isDirty, false);
  assert.deepEqual(state.errors, {});
  assert.equal(state.productQuery, '');
  assert.equal(h.quotes.length, 0);
});

test('a shipping quote arriving after Discard cannot overwrite restored form', async () => {
  const h = stateHarness();
  let state = h.render();
  state.setFormValue('customer_id', 'c1');
  state.addProduct({ product_id: 'p1', unit_price: 10 });
  h.render(true);
  assert.equal(h.quotes.length, 1);
  h.render().discardChanges();
  h.quotes[0]({ shipping_fee: 100 });
  await Promise.resolve();
  state = h.render(true);
  assert.equal(state.form.shipping_fee, 0);
  assert.equal(state.items.length, 0);
  assert.equal(state.isDirty, false);
});

test('customer selection arriving after Discard cannot repopulate a blank order', async () => {
  const h = stateHarness();
  const selecting = h
    .render()
    .applyCustomer({ id: 'c1', name: 'Customer', email: 'test@example.com' });
  h.render().discardChanges();
  h.customerRequests[0]({ addresses: [] });
  await selecting;
  const state = h.render();
  assert.equal(state.form.customer_id, '');
  assert.equal(state.isDirty, false);
  assert.equal(state.isApplyingCustomer, false);
});

test('pristine Edit skips preview API and reason-only changes can still be discarded', async () => {
  const runtime = hooks();
  const messages = [];
  let previews = 0;
  let resets = 0;
  const editor = { form: {}, items: [], isDirty: false, discardChanges: () => resets++ };
  const shared = {
    useToast: () => ({
      info: (value) => messages.push(value),
      error: (value) => messages.push(value),
    }),
  };
  const { useFormSave } = load('../app/hooks/use-form-save.ts', { '@repo/shared': shared });
  const { useEditAdminOrderEditor } = load(base + 'hooks/use-edit-admin-order-editor.ts', {
    react: runtime.react,
    '@repo/shared': shared,
    'next/navigation': { useRouter: () => ({}) },
    '@/app/hooks/use-form-save': { useFormSave },
    '@/app/features/orders/hooks/useOrders': {
      usePreviewAdminOrderEdit: () => ({ mutateAsync: () => previews++ }),
      useUpdateAdminOrder: () => ({}),
    },
    '@/app/features/orders/admin-editor/utils/edit-order': {
      mapOrderToEditorInitialState: () => ({}),
      createAdminOrderEditFieldGuard: () => () => true,
    },
    '@/app/features/orders/admin-editor/model/schema': {},
    '@/app/features/orders/admin-editor/utils/utils': {},
    './use-admin-order-editor-state': { useAdminOrderEditorState: () => editor },
  });
  const detail = { order: { order_code: 'ORDER-1' }, capability: { can_edit: true } };
  const render = () => runtime.render(() => useEditAdminOrderEditor(detail));
  await render().controller.submit();
  assert.deepEqual(messages, ['No changes to save']);
  assert.equal(previews, 0);
  render().setEditReason('reason');
  assert.equal(render().controller.isDirty, true);
  render().controller.discardChanges();
  assert.equal(render().editReason, '');
  assert.equal(render().controller.isDirty, false);
  assert.equal(resets, 1);
});

test('untouched Order Create still runs validation and makes no write', async () => {
  let validations = 0;
  let writes = 0;
  const messages = [];
  const shared = {
    useToast: () => ({
      info: (value) => messages.push(value),
      error: (value) => messages.push(value),
    }),
  };
  const { useFormSave } = load('../app/hooks/use-form-save.ts', { '@repo/shared': shared });
  const { useCreateAdminOrderEditor } = load(base + 'hooks/use-create-admin-order-editor.ts', {
    '@repo/shared': shared,
    'next/navigation': { useRouter: () => ({}) },
    '@/app/hooks/use-form-save': { useFormSave },
    '@/app/features/orders/hooks/useOrders': {
      useCreateAdminOrder: () => ({ mutateAsync: () => writes++ }),
      usePreviewAdminOrderProForma: () => ({}),
    },
    './use-admin-order-editor-state': {
      useAdminOrderEditorState: () => ({ form: {}, items: [], isDirty: false, setErrors() {} }),
    },
    '../model/schema': {
      createAdminOrderSchema: {
        safeParse: () => {
          validations++;
          return { success: false, error: { issues: [] } };
        },
      },
    },
    '../utils/utils': {
      buildCreateAdminOrderPayload: () => ({}),
      mapValidationErrors: () => ({ items: 'Add products' }),
      validationSummary: () => 'Add products',
    },
  });
  await useCreateAdminOrderEditor().submit();
  assert.equal(validations, 1);
  assert.equal(writes, 0);
  assert.deepEqual(messages, ['Add products']);
});
