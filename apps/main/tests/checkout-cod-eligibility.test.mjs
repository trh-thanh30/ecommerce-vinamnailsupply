import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.resolve(testDirectory, '../app/views/checkout/cod-postcode-eligibility.ts');

async function loadEligibilityModule() {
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

test('resolves COD eligibility from a complete UK delivery postcode', async () => {
  const { resolveCodPostcodeEligibility } = await loadEligibilityModule();

  assert.equal(resolveCodPostcodeEligibility('L15 3JR', ['L']), 'eligible');
  assert.equal(resolveCodPostcodeEligibility('ch41 1aa', ['CH41']), 'eligible');
  assert.equal(resolveCodPostcodeEligibility('CH41 1AA', ['L']), 'ineligible');
  assert.equal(resolveCodPostcodeEligibility('L10 1AA', ['L1']), 'ineligible');
});

test('does not reject COD while a postcode is still incomplete', async () => {
  const { resolveCodPostcodeEligibility } = await loadEligibilityModule();

  assert.equal(resolveCodPostcodeEligibility('', ['L']), 'pending');
  assert.equal(resolveCodPostcodeEligibility('L15 3', ['L']), 'pending');
  assert.equal(resolveCodPostcodeEligibility('Liverpool', ['L']), 'pending');
});
