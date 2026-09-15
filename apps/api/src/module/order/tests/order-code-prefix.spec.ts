import {
  ORDER_CODE_PREFIX,
  resolveAdminOrderCodePrefix,
  resolveOrderCodePrefix,
} from '../utils/order-code-prefix';

describe('resolveAdminOrderCodePrefix', () => {
  it('always uses VNT for admin-created orders', () => {
    expect(resolveAdminOrderCodePrefix()).toBe(ORDER_CODE_PREFIX.ADMIN);
  });
});

describe('order code prefix matching', () => {
  it.each([
    ['ORD000001', ORDER_CODE_PREFIX.STANDARD],
    ['ORD-ADMIN-001', ORDER_CODE_PREFIX.STANDARD],
    ['VNT000001', ORDER_CODE_PREFIX.ADMIN],
    ['INV000001', ORDER_CODE_PREFIX.LEGACY_IN_STORE_CASH],
  ])('resolves %s to %s', (orderCode, expectedPrefix) => {
    expect(resolveOrderCodePrefix(orderCode)).toBe(expectedPrefix);
  });

  it('returns null for unsupported legacy prefixes', () => {
    expect(resolveOrderCodePrefix('ONLINE000001')).toBeNull();
  });
});
