import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = await readFile(new URL('../app/views/media/MediaView.tsx', import.meta.url), 'utf8');
const card = source.slice(source.indexOf('function AssetItem('));

test('media cards show unobstructed square previews with separate metadata and actions', () => {
  assert.ok(
    card.includes('relative aspect-square w-full'),
    'preview must have its own square frame',
  );
  assert.ok(card.includes('className="object-contain"'), 'images must fit without cropping');
  for (const oldStyle of [
    'bg-black/60',
    'backdrop-blur',
    'object-cover',
    'scale-110',
    'group-hover:opacity',
  ]) {
    assert.ok(!card.includes(oldStyle), `remove ${oldStyle}`);
  }
  assert.match(card, /line-clamp-2/);
  assert.match(card, /grid grid-cols-3[^"\n]*border-t/);
  assert.match(source, /grid-cols-2 gap-3 sm:grid-cols-3/);
});

test('media keeps copy, external open, upload and confirmed delete actions', () => {
  assert.match(card, /navigator.clipboard.writeText\(asset.url\)/);
  assert.match(card, /window.open\(asset.url, '_blank', 'noopener,noreferrer'\)/);
  assert.match(card, /onDelete\(\)/);
  assert.match(card, /disabled=\{isDeleting\}/);
  assert.match(source, /<BulkImageUploadDialog/);
  assert.match(source, /<ConfirmDialog/);
  assert.match(source, /deleteAssetMutation.mutate\(assetToDelete.id\)/);
});
