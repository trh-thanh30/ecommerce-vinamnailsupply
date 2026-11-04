import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const localRequire = createRequire(import.meta.url);
const filename = new URL('../../../packages/ui/src/editor.tsx', import.meta.url);

function renderEditor() {
  let quill;
  const changes = [];
  const loaded = { exports: {} };
  const output = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const requireSource = (name) => {
    if (name === 'react-quill-new')
      return {
        __esModule: true,
        default: (props) => {
          quill = props;
          return null;
        },
      };
    if (name.endsWith('.css')) return {};
    if (name === './lib/utils') return { cn: (...values) => values.filter(Boolean).join(' ') };
    return localRequire(name);
  };
  new Function('require', 'module', 'exports', output)(requireSource, loaded, loaded.exports);
  renderToStaticMarkup(
    React.createElement(loaded.exports.RichTextEditor, {
      value: 'Original description',
      onChange: (content) => changes.push(content),
    }),
  );
  return { quill, changes };
}

test('editor initialization and external resets do not mark the parent form dirty', () => {
  const { quill, changes } = renderEditor();
  quill.onChange('<p>Original&nbsp;description</p>', {}, 'api', {});
  quill.onChange('<p></p>', {}, 'silent', {});
  assert.deepEqual(changes, []);
});

test('typing and clearing editor content still update the parent form', () => {
  const { quill, changes } = renderEditor();
  quill.onChange('<p>Updated description</p>', {}, 'user', { getLength: () => 20 });
  quill.onChange('<p></p>', {}, 'user', { getLength: () => 1 });
  assert.deepEqual(changes, ['<p>Updated description</p>', '']);
});
