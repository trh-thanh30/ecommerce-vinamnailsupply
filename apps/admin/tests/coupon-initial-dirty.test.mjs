import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createFormControl } from 'react-hook-form';
import ts from 'typescript';

const path = new URL('../app/features/coupons/components/CouponForm.tsx', import.meta.url);
const source = ts.createSourceFile(
  'CouponForm.tsx',
  readFileSync(path, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
let defaultsExpression;
const registrations = new Map();
function visit(node) {
  if (ts.isCallExpression(node)) {
    if (node.expression.getText(source) === 'useForm') {
      defaultsExpression = node.arguments[0].properties
        .find((property) => property.name?.getText(source) === 'defaultValues')
        .initializer.getText(source);
    }
    if (node.expression.getText(source) === 'form.register' && node.arguments[1]) {
      const field = node.arguments[0]
        .getText(source)
        .replaceAll(/['`]/g, '')
        .replace('${index}', '0');
      registrations.set(field, new Function(`return (${node.arguments[1].getText(source)});`)());
    }
  }
  ts.forEachChild(node, visit);
}
visit(source);
const defaultsFor = new Function('initialData', `return (${defaultsExpression});`);

for (const rule_type of ['FLAT', 'QUANTITY_TIER']) {
  test(`Coupon Edit ${rule_type} stays clean when inputs mount with Decimal strings from API`, () => {
    const initialData = {
      code: 'SAVE10',
      name: 'Saved coupon',
      type: 'PERCENTAGE',
      target: 'ALL',
      rule_type,
      discount_value: '10',
      max_discount: '50',
      min_order_value: '100',
      usage_limit: 5,
      per_user_limit: 2,
      quantity_tiers:
        rule_type === 'QUANTITY_TIER'
          ? [{ min_quantity: 2, discount_value: '15', max_discount: '20' }]
          : [],
    };
    const form = createFormControl({ defaultValues: defaultsFor(initialData) });
    form.control._state.mount = true;
    const fields = [
      'discount_value',
      'max_discount',
      'min_order_value',
      'usage_limit',
      'per_user_limit',
    ];
    if (rule_type === 'QUANTITY_TIER')
      fields.push(
        'quantity_tiers.0.min_quantity',
        'quantity_tiers.0.discount_value',
        'quantity_tiers.0.max_discount',
      );
    for (const field of fields) {
      form.register(field, registrations.get(field));
      const value = form.getValues(field);
      form.setValue(field, value == null ? '' : String(value));
    }
    assert.equal(
      form.control._getDirty(),
      false,
      'Input number conversion must not differ from defaults',
    );
    form.setValue('discount_value', '25', { shouldDirty: true });
    assert.equal(form.control._getDirty(), true);
    form.setValue('discount_value', '10', { shouldDirty: true });
    assert.equal(form.control._getDirty(), false);
    form.reset();
    assert.equal(form.control._getDirty(), false);
  });
}

test('Coupon defaults preserve empty nullable values and numeric zero', () => {
  const empty = defaultsFor(undefined);
  assert.equal(empty.discount_value, 0);
  assert.equal(empty.max_discount, null);
  assert.equal(empty.min_order_value, null);
  assert.equal(empty.usage_limit, null);
  assert.equal(empty.per_user_limit, 1);
  const zero = defaultsFor({
    discount_value: '0',
    max_discount: '0',
    min_order_value: '0',
    quantity_tiers: [{ min_quantity: 1, discount_value: '0', max_discount: null }],
  });
  assert.equal(zero.discount_value, 0);
  assert.equal(zero.max_discount, 0);
  assert.equal(zero.min_order_value, 0);
  assert.equal(zero.quantity_tiers[0].max_discount, null);
});
