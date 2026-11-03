import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { createFormControl } from 'react-hook-form';

function harness() {
  const messages = [];
  const loaded = { exports: {} };
  const output = ts.transpileModule(
    readFileSync(new URL('../app/hooks/use-form-save.ts', import.meta.url), 'utf8'),
    {
      compilerOptions: { module: ts.ModuleKind.CommonJS },
    },
  ).outputText;
  new Function('require', 'module', 'exports', output)(
    () => ({ useToast: () => ({ info: (message) => messages.push(message) }) }),
    loaded,
    loaded.exports,
  );
  return { useFormSave: loaded.exports.useFormSave, messages };
}

test('pristine submit shows one toast before validation and never calls the API', () => {
  const { useFormSave, messages } = harness();
  let prevented = 0;
  let validated = 0;
  let writes = 0;
  const save = useFormSave(false, false, () => {
    validated++;
    writes++;
  });
  save({ preventDefault: () => prevented++ });
  assert.equal(prevented, 1);
  assert.equal(validated, 0);
  assert.equal(writes, 0);
  assert.deepEqual(messages, ['No changes to save']);
});

test('dirty submit keeps the original validation, arguments and async result', async () => {
  const { useFormSave, messages } = harness();
  let writes = 0;
  const event = {};
  const save = useFormSave(true, false, async (submittedEvent) => {
    assert.equal(submittedEvent, event);
    writes++;
    return 'saved';
  });
  assert.equal(await save(event), 'saved');
  assert.equal(writes, 1);
  assert.deepEqual(messages, []);
});

test('pending requests cannot submit twice or emit a no-change toast', () => {
  const { useFormSave: guard, messages } = harness();
  for (const isDirty of [false, true]) {
    let prevented = false;
    guard(isDirty, true, () => assert.fail('Must not submit while pending'))({
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(prevented, true);
  }
  assert.deepEqual(messages, []);
});

test('floating Save invokes the same guard without requiring a submit event', () => {
  const { useFormSave, messages } = harness();
  useFormSave(false, false, () => assert.fail('Must not submit a clean form'))();
  assert.deepEqual(messages, ['No changes to save']);
});

test('untouched Create delegates to real form validation and focuses the first error', async () => {
  const { useFormSave, messages } = harness();
  let focused = '';
  let writes = 0;
  const form = createFormControl({ defaultValues: { name: '' } });
  form.register('name', { required: 'Name is required' }).ref({
    name: 'name',
    value: '',
    focus: () => {
      focused = 'name';
    },
  });
  const save = useFormSave(
    false,
    false,
    form.handleSubmit(() => {
      writes++;
    }),
    'create',
  );
  await save();
  assert.equal(focused, 'name');
  assert.equal(writes, 0);
  assert.deepEqual(messages, []);
});

test('Create remains blocked while submitting, including untouched forms', () => {
  const { useFormSave, messages } = harness();
  useFormSave(false, true, () => assert.fail('Pending Create cannot submit again'), 'create')();
  assert.deepEqual(messages, []);
});
