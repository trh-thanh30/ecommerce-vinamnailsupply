import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('category image preview keeps actions below the image in a single frame', async () => {
  const source = await readFile(
    new URL('../app/views/categories/CategoryFormView.tsx', import.meta.url),
    'utf8',
  );
  const preview = source.slice(
    source.indexOf('{imagePreview ? ('),
    source.indexOf('{imageFile && ('),
  );

  assert.ok(!preview.includes('absolute right-2 top-2'), 'actions must not overlay the image');
  assert.ok(
    preview.includes('relative aspect-square w-full bg-muted/10'),
    'preview must use the full-width square frame',
  );
  assert.ok(!preview.includes('relative h-40'), 'preview must not be restricted to 160px');
  assert.match(
    preview,
    /<\/div>\s*<div className="flex items-center justify-end gap-2 border-t p-2">/,
  );
  assert.match(preview, /className="object-contain"/);
  assert.match(preview, /onClick=\{\(\) => imageInputRef.current\?\.click\(\)\}/);
  assert.match(preview, /onClick=\{clearImage\}/);
  assert.match(preview, /aria-label="Remove category image"/);
});
