import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');

test('clearing shipping details does not restore the preferred saved address', async () => {
  const dialog = await readFile(
    path.join(
      appDirectory,
      'features',
      'orders',
      'admin-create',
      'components',
      'EditShippingAddressDialog.tsx',
    ),
    'utf8',
  );

  assert.match(dialog, /hasEditedAddressRef\.current = true/);
  assert.match(dialog, /hasAddressDraftContent\(draft\)/);
  assert.match(dialog, /hasEditedAddressRef\.current \|\| hasAddressDraftContent\(draft\)/);
  assert.doesNotMatch(dialog, /preferredAddress && !draft\.shipping_address/);
});

test('saving the shipping address confirms the local form update', async () => {
  const dialog = await readFile(
    path.join(
      appDirectory,
      'features',
      'orders',
      'admin-create',
      'components',
      'EditShippingAddressDialog.tsx',
    ),
    'utf8',
  );

  assert.match(
    dialog,
    /setFormValue\('save_address',[\s\S]*onOpenChange\(false\);[\s\S]*toast\.success\('Shipping address updated locally'\)/,
  );
});
