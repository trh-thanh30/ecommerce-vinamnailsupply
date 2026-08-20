import assert from 'node:assert/strict';
import test from 'node:test';
import { collectPaginatedItems } from '../app/sitemap-pagination.js';

test('collectPaginatedItems includes records from every API page', async () => {
  const requestedPages = [];
  const products = await collectPaginatedItems(async (page) => {
    requestedPages.push(page);

    return {
      data: [{ id: `product-${page}` }],
      totalPages: 2,
    };
  });

  assert.deepEqual(requestedPages, [1, 2]);
  assert.deepEqual(products, [{ id: 'product-1' }, { id: 'product-2' }]);
});
