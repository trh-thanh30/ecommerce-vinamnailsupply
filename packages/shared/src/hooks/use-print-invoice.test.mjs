import assert from 'node:assert/strict';
import test from 'node:test';

import { isIosDevice, isMobileDevice } from './invoice-platform.ts';
import { buildInvoiceEndpoint } from './invoice-endpoint.ts';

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

test('adds the thermal format to customer and admin invoice endpoints', () => {
  assert.equal(
    buildInvoiceEndpoint({
      orderCode: 'ORD/001',
      format: 'THERMAL_80',
    }),
    '/order/code/ORD%2F001/invoice.pdf?format=THERMAL_80',
  );
  assert.equal(
    buildInvoiceEndpoint({
      orderCode: 'ORD001',
      scope: 'admin',
      format: 'THERMAL_80',
    }),
    '/order/admin/ORD001/invoice.pdf?format=THERMAL_80',
  );
  assert.equal(buildInvoiceEndpoint({ orderCode: 'ORD001' }), '/order/code/ORD001/invoice.pdf');
});
