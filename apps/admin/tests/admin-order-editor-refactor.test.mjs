import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const appDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../app');
const readAppFile = (...segments) => readFile(path.join(appDirectory, ...segments), 'utf8');

test('create order route uses the shared order editor in create mode', async () => {
  const [route, createEditor, view] = await Promise.all([
    readAppFile('(dashboard)', 'orders', 'create', 'page.tsx'),
    readAppFile('features', 'orders', 'admin-editor', 'components', 'CreateAdminOrderEditor.tsx'),
    readAppFile('views', 'orders', 'AdminOrderEditorView.tsx'),
  ]);

  assert.match(route, /CreateAdminOrderEditor/);
  assert.match(createEditor, /useCreateAdminOrderEditor/);
  assert.match(createEditor, /AdminOrderEditorView controller=\{controller\}/);
  assert.match(view, /controller: AdminOrderEditorController/);
  assert.doesNotMatch(view, /useCreateAdminOrderEditor/);
  assert.doesNotMatch(view, /useAdminOrderCreateForm/);
});

test('order editor state is independent from create and preview mutations', async () => {
  const [state, createAdapter, controller] = await Promise.all([
    readAppFile('features', 'orders', 'admin-editor', 'hooks', 'use-admin-order-editor-state.ts'),
    readAppFile('features', 'orders', 'admin-editor', 'hooks', 'use-create-admin-order-editor.ts'),
    readAppFile('features', 'orders', 'admin-editor', 'model', 'controller.ts'),
  ]);

  assert.match(state, /useAdminOrderEditorState/);
  assert.match(state, /replaceEditorState/);
  assert.doesNotMatch(state, /useCreateAdminOrder/);
  assert.doesNotMatch(state, /usePreviewAdminOrderProForma/);
  assert.doesNotMatch(state, /useRouter/);

  assert.match(createAdapter, /useAdminOrderEditorState/);
  assert.match(createAdapter, /useCreateAdminOrder/);
  assert.match(createAdapter, /usePreviewAdminOrderProForma/);
  assert.match(controller, /mode: 'create' \| 'edit'/);
  assert.match(controller, /canEditField/);
});

test('shared editor components depend on the neutral controller contract', async () => {
  const components = await Promise.all(
    [
      'AdminOrderCustomerSection.tsx',
      'AdminOrderDetailsSection.tsx',
      'AdminOrderEditorHeader.tsx',
      'AdminOrderProductsSection.tsx',
      'AdminOrderShippingAddressSection.tsx',
    ].map((file) => readAppFile('features', 'orders', 'admin-editor', 'components', file)),
  );

  for (const component of components) {
    assert.match(component, /admin-editor\/model\/controller/);
    assert.doesNotMatch(component, /use-create-admin-order-editor/);
  }
});
