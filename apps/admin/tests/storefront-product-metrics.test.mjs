import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path) {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const loadedModule = { exports: {} };
  new Function('require', 'module', 'exports', output)(
    (name) => (name === '@repo/shared' ? require('@repo/shared/core') : require(name)),
    loadedModule,
    loadedModule.exports,
  );
  return loadedModule.exports;
}
const { getStorefrontGeneralDefaultValues } = load(
  '../app/views/settings/components/storefront-setting-form.utils.ts',
);
const { storefrontGeneralSettingSchema } = load('../app/schema/settings.schema.ts');

test('general settings enable both metrics by default and preserve saved false values', () => {
  const defaults = getStorefrontGeneralDefaultValues();
  assert.equal(defaults.show_product_views, true);
  assert.equal(defaults.show_products_sold, true);
  const disabled = getStorefrontGeneralDefaultValues({
    ...defaults,
    show_product_views: false,
    show_products_sold: false,
  });
  const parsed = storefrontGeneralSettingSchema.parse(disabled);
  assert.equal(parsed.show_product_views, false);
  assert.equal(parsed.show_products_sold, false);
  assert.equal(
    getStorefrontGeneralDefaultValues({ ...defaults, show_product_views: undefined })
      .show_product_views,
    true,
  );
});
