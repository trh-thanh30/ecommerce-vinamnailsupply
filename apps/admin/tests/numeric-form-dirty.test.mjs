import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createFormControl } from 'react-hook-form';
import ts from 'typescript';

function registrationOptions(path, field) {
  const source = ts.createSourceFile(
    path,
    readFileSync(new URL(path, import.meta.url), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  let options;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 'form.register') {
      const name = node.arguments[0]
        .getText(source)
        .replaceAll(/['`]/g, '')
        .replace('${index}', '0');
      if (name === field && node.arguments[1]) options = node.arguments[1].getText(source);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(options, `Missing registration options for ${field}`);
  return new Function(`return (${options});`)();
}

const coupon = '../app/features/coupons/components/CouponForm.tsx';
const shipping = '../app/features/shipping-fees/components/ShippingConfigDialogs.tsx';
const cases = [
  [coupon, 'discount_value', 0],
  [coupon, 'per_user_limit', 1],
  ...['min_order_value', 'max_discount', 'usage_limit', 'quantity_tiers.0.max_discount'].flatMap(
    (field) => [
      [coupon, field, null],
      [coupon, field, 5],
    ],
  ),
  [coupon, 'quantity_tiers.0.min_quantity', 1],
  [coupon, 'quantity_tiers.0.discount_value', 10],
  ['../app/views/settings/VatCategoryFormView.tsx', 'rate', 20],
  ...['price', 'weight_from', 'weight_to'].map((field) => [shipping, field, 0]),
];

for (const [path, field, initial] of cases) {
  test(`${field} (${initial}) becomes clean after restoring its original value in ${path}`, () => {
    const form = createFormControl({ defaultValues: { value: initial } });
    form.register('value', registrationOptions(path, field));
    form.control._state.mount = true;
    form.setValue('value', '123', { shouldDirty: true });
    assert.equal(form.control._getDirty(), true);
    form.setValue('value', initial === null ? '' : String(initial), { shouldDirty: true });
    assert.equal(form.getValues('value'), initial);
    assert.equal(form.control._getDirty(), false);
    if (initial !== null) {
      form.setValue('value', '', { shouldDirty: true });
      assert.equal(form.control._getDirty(), true, 'Removing a saved number is a real change');
    }
  });
}
