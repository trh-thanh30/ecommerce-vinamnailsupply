import assert from 'node:assert/strict';
import test from 'node:test';

import { isIosDevice, isMobileDevice } from './invoice-platform.ts';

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
