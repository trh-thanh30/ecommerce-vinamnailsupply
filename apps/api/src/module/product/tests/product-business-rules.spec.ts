import { customer_tier, user_role } from '@prisma/client';
import {
  canAccessInactiveProducts,
  serializeProduct,
  validatePhysicalShippingFields,
  validateProductPrices,
} from '../use-cases/product-business-rules';

describe('product business rules', () => {
  describe('canAccessInactiveProducts', () => {
    it('allows admin and staff users', () => {
      expect(canAccessInactiveProducts({ role: user_role.ADMIN })).toBe(true);
      expect(canAccessInactiveProducts({ role: user_role.STAFF })).toBe(true);
    });

    it('rejects public/customer users', () => {
      expect(canAccessInactiveProducts({ role: user_role.CUSTOMER })).toBe(
        false,
      );
      expect(canAccessInactiveProducts(null)).toBe(false);
    });
  });

  describe('validateProductPrices', () => {
    it('accepts valid public, sale, wholesale, and cost prices', () => {
      expect(() => validateProductPrices(100, 80, 70, 60)).not.toThrow();
    });

    it('rejects a negative base price', () => {
      expect(() => validateProductPrices(-1)).toThrow(
        'Base price must be at least 0',
      );
    });

    it('requires sale and wholesale prices to be lower than base price', () => {
      expect(() => validateProductPrices(100, 100)).toThrow(
        'Sale price must be lower than base price',
      );
      expect(() => validateProductPrices(100, undefined, 100)).toThrow(
        'Wholesale price must be lower than base price',
      );
    });

    it('rejects cost price higher than base price', () => {
      expect(() =>
        validateProductPrices(100, undefined, undefined, 101),
      ).toThrow('Cost price cannot be higher than base price');
    });
  });

  describe('validatePhysicalShippingFields', () => {
    it('rejects negative dimensions and invalid parcel type', () => {
      expect(() => validatePhysicalShippingFields({ weight: -1 })).toThrow(
        'weight must be at least 0',
      );
      expect(() =>
        validatePhysicalShippingFields({ parcel_type: 'BOX' }),
      ).toThrow('Parcel type must be LETTER, LARGE_LETTER, or SMALL_PARCEL');
    });

    it('requires weight or full dimensions for special physical products', () => {
      expect(() => validatePhysicalShippingFields({ is_liquid: true })).toThrow(
        'Liquid, flammable, or big size products require weight or full dimensions',
      );

      expect(() =>
        validatePhysicalShippingFields({ is_liquid: true, weight: 1 }),
      ).not.toThrow();
      expect(() =>
        validatePhysicalShippingFields({
          is_big_size: true,
          length: 1,
          width: 1,
          height: 1,
        }),
      ).not.toThrow();
    });

    it('does not require shipping measurements for non-physical products', () => {
      expect(() =>
        validatePhysicalShippingFields({
          is_physical: false,
          is_flammable: true,
        }),
      ).not.toThrow();
    });
  });

  describe('serializeProduct', () => {
    it('attaches public and wholesale display prices to product and variants', () => {
      const product = {
        id: 'product-1',
        base_price: 100,
        sale_price: 80,
        wholesale_price: 70,
        variants: [
          {
            id: 'variant-1',
            price: 90,
            wholesale_price: 65,
          },
        ],
      };

      const publicProduct = serializeProduct(product);
      expect(publicProduct.display_price).toBe(80);
      expect(publicProduct.display_compare_price).toBe(100);
      expect(publicProduct.price_tier).toBe('PUBLIC');
      expect(publicProduct.variants[0].display_price).toBe(90);

      const wholesaleProduct = serializeProduct(
        product,
        customer_tier.WHOLESALE,
      );
      expect(wholesaleProduct.display_price).toBe(70);
      expect(wholesaleProduct.display_compare_price).toBe(80);
      expect(wholesaleProduct.price_tier).toBe('WHOLESALE');
      expect(wholesaleProduct.variants[0].display_price).toBe(65);
    });
  });
});
