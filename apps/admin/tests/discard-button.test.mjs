import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const filename = new URL('../app/components/ui/discard-button.tsx', import.meta.url);
const localRequire = createRequire(import.meta.url);

function harness(isDirty, disabled = false) {
  let open = false;
  let discarded = 0;
  let button;
  let dialog;
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  const requireSource = (name) => {
    if (name === 'react')
      return {
        useState: () => [
          open,
          (next) => {
            open = next;
          },
        ],
      };
    if (name === '@repo/ui/button')
      return {
        Button: (props) => {
          button = props;
          return null;
        },
      };
    if (name === '@repo/ui/confirm-dialog')
      return {
        ConfirmDialog: (props) => {
          dialog = props;
          return null;
        },
      };
    return localRequire(name);
  };
  new Function('require', 'module', 'exports', source)(requireSource, loaded, loaded.exports);
  const render = () =>
    renderToStaticMarkup(
      React.createElement(loaded.exports.DiscardButton, {
        isDirty,
        disabled,
        onDiscard: () => {
          discarded++;
        },
      }),
    );
  render();
  return {
    setDirty: (next) => {
      isDirty = next;
      render();
    },
    click: () => {
      button.onClick();
      render();
    },
    cancel: () => {
      dialog.onOpenChange(false);
      render();
    },
    confirm: () => dialog.onConfirm(),
    get open() {
      return dialog.open;
    },
    get discarded() {
      return discarded;
    },
    get type() {
      return button.type;
    },
    get disabled() {
      return button.disabled;
    },
  };
}

test('unchanged form keeps Discard visible but disabled and performs no action', () => {
  const view = harness(false);
  assert.equal(view.disabled, true);
  view.click();
  assert.equal(view.discarded, 0);
  assert.equal(view.open, false);
  assert.equal(view.type, 'button');
});

test('changed form waits for confirmation before discarding', () => {
  const view = harness(true);
  assert.equal(view.disabled, false);
  view.click();
  assert.equal(view.open, true);
  assert.equal(view.discarded, 0);
  view.confirm();
  assert.equal(view.discarded, 1);
});

test('Discard enables for edits and disables again when the form becomes clean', () => {
  const view = harness(false);
  assert.equal(view.disabled, true);
  view.setDirty(true);
  assert.equal(view.disabled, false);
  view.setDirty(false);
  assert.equal(view.disabled, true);
});

test('pending form keeps Discard disabled even when there are edits', () => {
  const view = harness(true, true);
  assert.equal(view.disabled, true);
});

test('keeping edits closes the dialog without discarding and allows retry', () => {
  const view = harness(true);
  view.click();
  view.cancel();
  assert.equal(view.open, false);
  assert.equal(view.discarded, 0);
  view.click();
  assert.equal(view.open, true);
  view.confirm();
  assert.equal(view.discarded, 1);
});

// Exercise the actual page callbacks independently of API hooks and the large form trees.
function pageDiscardHandler(relativePath, environment, variableName = 'handleDiscard') {
  const file = ts.createSourceFile(
    relativePath,
    readFileSync(new URL(relativePath, import.meta.url), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  let handler;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText(file) === variableName) {
      handler = node.initializer.getText(file);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  assert.ok(handler, `${variableName} exists in ${relativePath}`);
  return new Function(...Object.keys(environment), `return (${handler});`)(
    ...Object.values(environment),
  );
}

for (const page of [
  'views/categories/CategoryFormView.tsx',
  'views/brands/BrandFormView.tsx',
  'views/settings/VatCategoryFormView.tsx',
  'features/coupons/components/CouponForm.tsx',
]) {
  test(`${page} resets its form without navigating away`, () => {
    const resets = [];
    const initialValues = { name: 'Original' };
    const discard = pageDiscardHandler(`../app/${page}`, {
      router: { push: () => assert.fail('Discard must stay on the current page') },
      form: { reset: (values) => resets.push(values) },
      defaultFormValues: initialValues,
      defaultValues: initialValues,
      initialData: { image_url: 'original.jpg' },
      imagePreview: 'original.jpg',
      imageInputRef: { current: { value: '' } },
      setImageFile: () => {},
      setImagePreview: () => {},
      setLogoFile: () => {},
      setLogoPreview: () => {},
      setIsQuickActionOpen: () => {},
    });
    discard();
    assert.equal(resets.length, 1);
  });
}

test('Product discard restores values, images and file input without navigation', () => {
  const resets = [];
  const images = [];
  const initialValues = { name: 'Original' };
  const initialImages = ['original.jpg'];
  const fileInputRef = { current: { value: 'new-image.jpg' } };
  const discard = pageDiscardHandler('../app/views/products/ProductFormView.tsx', {
    router: { push: () => assert.fail('Discard must stay on the current page') },
    form: { reset: (values) => resets.push(values) },
    defaultFormValues: initialValues,
    initImages: initialImages,
    setPreviewImages: (values) => images.push(values),
    fileInputRef,
    setIsQuickActionOpen: () => {},
  });
  discard();
  assert.deepEqual(resets, [initialValues]);
  assert.deepEqual(images, [initialImages]);
  assert.equal(fileInputRef.current.value, '');
});

for (const isCreateMode of [true, false]) {
  test(`Customer ${isCreateMode ? 'create' : 'edit'} discard resets the relevant forms and avatar`, () => {
    const actions = [];
    const discard = pageDiscardHandler('../app/views/customers/CustomerFormView.tsx', {
      isCreateMode,
      router: { push: () => assert.fail('Discard must not navigate') },
      createForm: { reset: () => actions.push('create') },
      infoForm: { reset: () => actions.push('info') },
      passwordForm: { reset: () => actions.push('password') },
      setCreateAvatarFile: (value) => actions.push(['createAvatar', value]),
      setEditAvatarFile: (value) => actions.push(['editAvatar', value]),
    });
    discard();
    assert.deepEqual(
      actions,
      isCreateMode
        ? ['create', ['createAvatar', null]]
        : ['info', 'password', ['editAvatar', null]],
    );
  });
}

for (const orderCodeParam of ['', '#ORDER-12']) {
  test(`Refund discard keeps the loaded order when URL code is ${JSON.stringify(orderCodeParam)}`, () => {
    const values = {};
    const environment = {
      orderCodeParam,
      setOrderCode: () => assert.fail('Discard must keep the loaded order'),
      setOrderCodeInput: () => assert.fail('Discard must not reset the order search'),
      router: { push: () => assert.fail('Discard must not navigate') },
    };
    for (const name of [
      'Mode',
      'Reason',
      'NotifyCustomer',
      'SelectedRefundItems',
      'ReturnFullRefundToInventory',
      'IsConfirmOpen',
    ]) {
      environment[`set${name}`] = (value) => {
        values[name] = value;
      };
    }
    pageDiscardHandler('../app/views/orders/OrderRefundFormView.tsx', environment)();
    assert.deepEqual(values, {
      Mode: 'PARTIAL',
      Reason: 'Out of stock',
      NotifyCustomer: true,
      SelectedRefundItems: {},
      ReturnFullRefundToInventory: false,
      IsConfirmOpen: false,
    });
  });
}

test('Refund dirty state tracks refund setup instead of the order search', () => {
  const initial = {
    orderCodeParam: '',
    orderCodeInput: 'ORD000039',
    orderCode: 'ORD000039',
    mode: 'PARTIAL',
    reason: 'Out of stock',
    notifyCustomer: true,
    selectedRefundItems: {},
    returnFullRefundToInventory: false,
  };
  const dirty = (overrides = {}) =>
    pageDiscardHandler(
      '../app/views/orders/OrderRefundFormView.tsx',
      { ...initial, ...overrides },
      'isDirty',
    );
  assert.equal(dirty(), false, 'Loading an order alone is clean');
  assert.equal(
    dirty({ orderCodeInput: 'ORD000040' }),
    false,
    'Searching is separate from refund edits',
  );
  for (const change of [
    { mode: 'FULL' },
    { reason: 'Changed reason' },
    { notifyCustomer: false },
    {
      selectedRefundItems: {
        item1: { quantity: 1, return_to_inventory: false, restock_quantity: 0 },
      },
    },
    { returnFullRefundToInventory: true },
  ])
    assert.equal(dirty(change), true);
});

for (const setting of [
  undefined,
  {
    name: 'Saved',
    free_shipping_enabled: false,
    free_shipping_min_order_value: '200',
    regular_shipping_enabled: false,
    regular_shipping_fee: '12',
    regular_free_shipping_min_order_value: '250',
    combine_regular_fee_with_measured: true,
    liquid_shipping_enabled: false,
    liquid_shipping_fee_per_package: '15',
    liquid_units_per_package: '6',
    is_default: true,
  },
]) {
  test(`Shipping setting discard restores ${setting ? 'saved values' : 'creation defaults'} in place`, () => {
    const values = {};
    const environment = { setting, useCallback: (callback) => callback };
    for (const name of [
      'Name',
      'Enabled',
      'Threshold',
      'RegularEnabled',
      'RegularFee',
      'RegularThreshold',
      'CombineRegularFeeWithMeasured',
      'LiquidEnabled',
      'LiquidFee',
      'LiquidUnits',
      'IsDefault',
    ]) {
      environment[`set${name}`] = (value) => {
        values[name] = value;
      };
    }
    pageDiscardHandler('../app/views/shipping-fees/ShippingSettingFormView.tsx', environment)();
    assert.deepEqual(
      values,
      setting
        ? {
            Name: 'Saved',
            Enabled: false,
            Threshold: 200,
            RegularEnabled: false,
            RegularFee: 12,
            RegularThreshold: 250,
            CombineRegularFeeWithMeasured: true,
            LiquidEnabled: false,
            LiquidFee: 15,
            LiquidUnits: 6,
            IsDefault: true,
          }
        : {
            Name: '',
            Enabled: true,
            Threshold: 150,
            RegularEnabled: true,
            RegularFee: 8,
            RegularThreshold: 150,
            CombineRegularFeeWithMeasured: false,
            LiquidEnabled: true,
            LiquidFee: 8,
            LiquidUnits: 4,
            IsDefault: false,
          },
    );
  });
}
