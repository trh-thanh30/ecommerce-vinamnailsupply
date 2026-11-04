import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(file, mocks) {
  const loaded = { exports: {} };
  const code = ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', code)(
    (name) => (name in mocks ? mocks[name] : require(name)),
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}

test('Variant Edit skips validation/callback when pristine, Create and changed Edit still validate', async () => {
  const messages = [];
  let validated = 0;
  let submitted = 0;
  let dirty = false;
  const { useFormSave } = load('../app/hooks/use-form-save.ts', {
    '@repo/shared': { useToast: () => ({ info: (value) => messages.push(value) }) },
  });
  const ui = new Proxy({}, { get: (_, name) => String(name) });
  const { VariantModal } = load('../app/features/products/components/VariantModal.tsx', {
    react: { useEffect() {} },
    '@/app/hooks/use-form-save': { useFormSave },
    '@/app/schema/variant.schema': {},
    '@hookform/resolvers/zod': { zodResolver: () => ({}) },
    '@repo/ui/button': ui,
    '@repo/ui/dialog': ui,
    '@repo/ui/input': ui,
    '@repo/ui/label': ui,
    '@repo/ui/lib/utils': { cn: () => '' },
    '@repo/ui/numeric-input': ui,
    'react-hook-form': {
      Controller: 'Controller',
      useFieldArray: () => ({ fields: [] }),
      useForm: () => ({
        watch() {},
        register: () => ({}),
        formState: { isDirty: dirty, errors: {} },
        handleSubmit: (callback) => () => {
          validated++;
          callback({ options: [] });
        },
      }),
    },
  });
  const submit = async (initialData, isSubmitting = false) => {
    const tree = VariantModal({
      open: true,
      initialData,
      isSubmitting,
      onSubmit: () => submitted++,
    });
    const form = tree.props.children.props.children;
    await form.props.onSubmit({ stopPropagation() {}, preventDefault() {} });
  };
  await submit({ name: 'Saved Variant' });
  assert.equal(validated, 0);
  assert.equal(submitted, 0);
  assert.deepEqual(messages, ['No changes to save']);
  await submit(undefined);
  assert.equal(validated, 1);
  dirty = true;
  await submit({ name: 'Saved Variant' });
  assert.equal(validated, 2);
  assert.equal(submitted, 2);
  await submit({ name: 'Saved Variant' }, true);
  assert.equal(submitted, 2);
});
