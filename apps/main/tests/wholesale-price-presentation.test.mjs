import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const presentationPath = path.resolve(testDirectory, '../app/utils/product-price-presentation.ts');

async function loadPresentationModule() {
  const source = await readFile(presentationPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: presentationPath,
  }).outputText;
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`;
  return import(moduleUrl);
}

test('wholesale prices use salon-price presentation instead of sale presentation', async () => {
  const { resolveProductPricePresentation } = await loadPresentationModule();
  const presentation = resolveProductPricePresentation({
    price: 7,
    comparePrice: 9,
    priceTier: 'WHOLESALE',
    isNew: false,
  });

  assert.equal(presentation.badgeText, 'SALON PRICE');
  assert.equal(presentation.hasComparePrice, true);
  assert.equal(presentation.isWholesalePrice, true);
  assert.equal(presentation.isSalePrice, false);
  assert.equal(presentation.savingsPercent, 22);
});

test('public reductions remain sales and products without reductions may remain new', async () => {
  const { resolveProductPricePresentation } = await loadPresentationModule();

  assert.deepEqual(
    resolveProductPricePresentation({
      price: 7,
      comparePrice: 9,
      priceTier: 'PUBLIC',
      isNew: false,
    }),
    {
      badgeText: 'SALE',
      hasComparePrice: true,
      isWholesalePrice: false,
      isSalePrice: true,
      savingsPercent: 22,
    },
  );
  assert.equal(
    resolveProductPricePresentation({
      price: 9,
      comparePrice: null,
      priceTier: 'PUBLIC',
      isNew: true,
    }).badgeText,
    'NEW',
  );
});

test('all product surfaces use the shared wholesale-aware presentation', async () => {
  const [card, preview, detail] = await Promise.all([
    readFile(path.resolve(testDirectory, '../app/components/products/ProductCard.tsx'), 'utf8'),
    readFile(path.resolve(testDirectory, '../app/components/ui/PreviewProduct.tsx'), 'utf8'),
    readFile(
      path.resolve(testDirectory, '../app/(shop)/product-category/components/ProductInfo.tsx'),
      'utf8',
    ),
  ]);

  for (const source of [card, preview, detail]) {
    assert.match(source, /resolveProductPricePresentation/);
  }
  assert.match(detail, /Your Salon Price/);
  assert.match(detail, /You save.*with your Salon account/);
  assert.doesNotMatch(detail, /vs retail/);
  assert.doesNotMatch(detail, /product\.price_tier === ['"]WHOLESALE['"]/);
});
