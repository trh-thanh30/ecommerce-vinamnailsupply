import { user_role } from '@prisma/client';
import {
  assertAdminAccess,
  assertCustomerExists,
  assertLoyaltyEligible,
} from '../use-cases/customer-business-rules';

describe('customer business rules', () => {
  describe('assertAdminAccess', () => {
    it('allows admin and staff users', () => {
      expect(() =>
        assertAdminAccess({ role: user_role.ADMIN } as any),
      ).not.toThrow();
      expect(() =>
        assertAdminAccess({ role: user_role.STAFF } as any),
      ).not.toThrow();
    });

    it('rejects normal users', () => {
      expect(() => assertAdminAccess({ role: user_role.USER } as any)).toThrow(
        'You do not have permission to access this resource',
      );
    });
  });

  describe('assertCustomerExists', () => {
    it('returns the customer when present', () => {
      expect(assertCustomerExists({ id: 'customer-1' })).toEqual({
        id: 'customer-1',
      });
    });

    it('throws when customer is missing', () => {
      expect(() => assertCustomerExists(null)).toThrow('Customer not found');
    });
  });

  describe('assertLoyaltyEligible', () => {
    it('rejects enabling loyalty for guest customers', () => {
      expect(() =>
        assertLoyaltyEligible({
          user_id: null,
          loyalty_enabled: true,
        } as any),
      ).toThrow('Loyalty points can only be enabled for registered customers');
    });

    it('allows loyalty for registered customers', () => {
      expect(() =>
        assertLoyaltyEligible({
          user_id: 'user-1',
          loyalty_enabled: true,
        } as any),
      ).not.toThrow();
    });
  });
});
