import assert from 'node:assert/strict';
import test from 'node:test';

import { resolveApiBaseUrl } from '../base-url.ts';

test('server requests prefer the internal API URL', () => {
  assert.equal(
    resolveApiBaseUrl({
      isServer: true,
      publicBaseUrl: 'https://api.example.com/api/v1',
      serverBaseUrl: 'http://backend:3000/api/v1',
    }),
    'http://backend:3000/api/v1',
  );
});

test('server requests fall back to the public API URL', () => {
  assert.equal(
    resolveApiBaseUrl({
      isServer: true,
      publicBaseUrl: 'https://api.example.com/api/v1',
    }),
    'https://api.example.com/api/v1',
  );
});

test('browser requests never use the internal API URL', () => {
  assert.equal(
    resolveApiBaseUrl({
      isServer: false,
      publicBaseUrl: 'https://api.example.com/api/v1',
      serverBaseUrl: 'http://backend:3000/api/v1',
    }),
    'https://api.example.com/api/v1',
  );
});

test('requests keep the existing local fallback when no URL is configured', () => {
  assert.equal(
    resolveApiBaseUrl({
      isServer: true,
    }),
    'http://localhost:3000',
  );
});
