import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { isIosDevice, isMobileDevice } from '../invoice-platform.ts';
import { buildInvoiceEndpoint } from '../invoice-endpoint.ts';

test('detects iPhone and iPad user agents', () => {
  assert.equal(
    isIosDevice({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
    }),
    true,
  );
});

test('does not classify Android or desktop as iOS', () => {
  assert.equal(
    isIosDevice({
      userAgent: 'Mozilla/5.0 (Linux; Android 12; Pixel 6)',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    }),
    false,
  );
  assert.equal(
    isIosDevice({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
      maxTouchPoints: 0,
    }),
    false,
  );
});

test('classifies Android and iOS as mobile devices', () => {
  assert.equal(
    isMobileDevice({
      userAgent: 'Mozilla/5.0 (Linux; Android 12; Pixel 6)',
      platform: 'Linux armv8l',
      maxTouchPoints: 5,
    }),
    true,
  );
  assert.equal(
    isMobileDevice({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)',
      platform: 'iPhone',
      maxTouchPoints: 5,
    }),
    true,
  );
  assert.equal(
    isMobileDevice({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
      maxTouchPoints: 0,
    }),
    false,
  );
});

test('builds customer and admin invoice endpoints without a format override', () => {
  assert.equal(
    buildInvoiceEndpoint({
      orderCode: 'ORD/001',
    }),
    '/order/code/ORD%2F001/invoice.pdf',
  );
  assert.equal(
    buildInvoiceEndpoint({
      orderCode: 'ORD001',
      scope: 'admin',
    }),
    '/order/admin/ORD001/invoice.pdf',
  );
  assert.equal(buildInvoiceEndpoint({ orderCode: 'ORD001' }), '/order/code/ORD001/invoice.pdf');
});

test('does not expose caller-selected invoice formats', async () => {
  const [endpointSource, hookSource] = await Promise.all([
    readFile(new URL('../invoice-endpoint.ts', import.meta.url), 'utf8'),
    readFile(new URL('../use-print-invoice.ts', import.meta.url), 'utf8'),
  ]);

  assert.doesNotMatch(endpointSource, /InvoicePdfFormat/);
  assert.doesNotMatch(endpointSource, /THERMAL_80/);
  assert.doesNotMatch(hookSource, /InvoicePdfFormat/);
});
