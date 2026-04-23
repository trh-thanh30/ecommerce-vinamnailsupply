import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { COMMON_HEADERS, apiUrl, rootUrl } from './config.js';

const SEARCH_TERMS = ['shoe', 'bag', 'watch', 'skin', 'shirt', 'dress'];

function expectOk(response, name, maxMs = 2000) {
  return check(response, {
    [`${name}: status is 2xx/3xx`]: (res) => res.status >= 200 && res.status < 400,
    [`${name}: response time < ${maxMs}ms`]: (res) => res.timings.duration < maxMs,
  });
}

export function browseCatalog() {
  const term = SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
  const page = Math.floor(Math.random() * 5) + 1;

  group('health', () => {
    const response = http.get(rootUrl('/health/live'), {
      headers: COMMON_HEADERS,
      tags: { endpoint: 'health_live' },
    });
    expectOk(response, 'GET /health/live', 1000);
  });

  group('catalog read endpoints', () => {
    const responses = http.batch([
      [
        'GET',
        apiUrl(`/products?page=${page}&limit=12`),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'products_list' } },
      ],
      [
        'GET',
        apiUrl(`/products?page=1&limit=12&q=${encodeURIComponent(term)}`),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'products_search' } },
      ],
      [
        'GET',
        apiUrl('/categories?page=1&limit=20'),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'categories_list' } },
      ],
      [
        'GET',
        apiUrl('/categories/tree'),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'categories_tree' } },
      ],
      [
        'GET',
        apiUrl('/brand?page=1&limit=20'),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'brand_list' } },
      ],
      [
        'GET',
        apiUrl('/brand/stats'),
        null,
        { headers: COMMON_HEADERS, tags: { endpoint: 'brand_stats' } },
      ],
    ]);

    expectOk(responses[0], 'GET /api/v1/products');
    expectOk(responses[1], 'GET /api/v1/products?q=');
    expectOk(responses[2], 'GET /api/v1/categories');
    expectOk(responses[3], 'GET /api/v1/categories/tree');
    expectOk(responses[4], 'GET /api/v1/brand');
    expectOk(responses[5], 'GET /api/v1/brand/stats');
  });

  sleep(Math.random() * 2 + 1);
}
