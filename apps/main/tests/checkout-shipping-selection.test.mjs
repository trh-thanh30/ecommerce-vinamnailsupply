import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.resolve(testDirectory, '../app/views/checkout/shipping-selection.utils.ts');

async function loadShippingSelectionModule() {
  const source = await readFile(sourcePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  }).outputText;
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(transpiled).toString('base64')}`;
  return import(moduleUrl);
}

test('uses the shipping service selected by the backend preview', async () => {
  const { resolvePreviewShippingServiceId } = await loadShippingSelectionModule();

  assert.equal(
    resolvePreviewShippingServiceId('old-service', 'best-value-service', [
      { service: { id: 'best-value-service' } },
    ]),
    'best-value-service',
  );
  assert.equal(
    resolvePreviewShippingServiceId('', 'best-value-service', [
      { service: { id: 'best-value-service' } },
    ]),
    'best-value-service',
  );
});

test('falls back safely when the preview has no selected shipping service', async () => {
  const { resolvePreviewShippingServiceId } = await loadShippingSelectionModule();

  assert.equal(resolvePreviewShippingServiceId('old-service', null, []), '');
  assert.equal(
    resolvePreviewShippingServiceId('old-service', null, [
      { service: { id: 'best-value-service' } },
    ]),
    'best-value-service',
  );
});

test('displays and submits the first best-value option while selection state is empty', async () => {
  const { resolveEffectiveShippingServiceId } = await loadShippingSelectionModule();
  const options = [
    { service: { id: 'best-value-service' } },
    { service: { id: 'customer-choice' } },
  ];

  assert.equal(resolveEffectiveShippingServiceId('', null, options), 'best-value-service');
  assert.equal(
    resolveEffectiveShippingServiceId('customer-choice', 'best-value-service', options),
    'customer-choice',
  );
});
