import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const filename = new URL('../app/views/products/ProductFormView.tsx', import.meta.url);
const source = ts.createSourceFile(
  'ProductFormView.tsx',
  readFileSync(filename, 'utf8'),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TSX,
);
let factory;
let pricingFunction;
const visit = (node) => {
  if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'defaultFormValues') {
    factory = node.initializer.arguments[0].getText(source);
  }
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'getRepresentativeVariantPricing') {
    pricingFunction = node.getText(source);
  }
  ts.forEachChild(node, visit);
};
visit(source);

function defaults(initialData) {
  const loaded = { exports: {} };
  const output = ts.transpileModule(`${pricingFunction}\nmodule.exports = (${factory});`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const initialVariantPricing = initialData?.variants?.reduce((lowest, variant) =>
    variant.price < lowest.price ? variant : lowest,
  );
  new Function('module', 'initialData', 'initialTags', 'initialVariantPricing', output)(
    loaded,
    initialData,
    [],
    initialVariantPricing,
  );
  return loaded.exports();
}

test('create and edit optional text inputs have the same empty baseline as the rendered inputs', () => {
  for (const initialData of [undefined, { name: 'Existing product', base_price: 10 }]) {
    const values = defaults(initialData);
    assert.deepEqual(
      values.image_files,
      [],
      'Adding then removing an upload restores the baseline',
    );
    for (const field of ['sku', 'barcode', 'description', 'short_desc']) {
      assert.equal(values[field], '', `${field} starts as an empty string`);
    }
    for (const field of ['sale_price', 'cost_price']) {
      assert.equal(
        Object.hasOwn(values, field),
        true,
        `${field} is present before Controller registration`,
      );
      assert.equal(values[field], undefined);
    }
  }
});

test('variant price synchronization agrees with the initial baseline', () => {
  const values = defaults({
    base_price: 40,
    sale_price: 30,
    wholesale_price: 20,
    cost_price: 15,
    variants: [
      { price: 25, cost_price: 10 },
      { price: 10, wholesale_price: 7, cost_price: 4 },
    ],
  });
  assert.equal(values.base_price, 10);
  assert.equal(values.sale_price, undefined);
  assert.equal(values.wholesale_price, 7);
  assert.equal(values.cost_price, 4);
});
