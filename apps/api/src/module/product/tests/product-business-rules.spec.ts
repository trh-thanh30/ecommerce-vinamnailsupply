import { customer_tier, user_role } from '@prisma/client';
import {
  canAccessInactiveProducts,
  serializeProduct,
  validateProductImageCount,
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
      expect(canAccessInactiveProducts({ role: user_role.USER })).toBe(false);
      expect(canAccessInactiveProducts(null)).toBe(false);
    });
  });

  describe('validateProductPrices', () => {
    it('allows valid pricing tiers', () => {
      expect(() => validateProductPrices(100, 80, 70, 50)).not.toThrow();
    });

    it('rejects a negative base price', () => {
      expect(() => validateProductPrices(-1)).toThrow(
        'Base price must be at least 0',
      );
    });

    it('rejects sale, wholesale, and cost prices that violate base price', () => {
      expect(() => validateProductPrices(100, 100)).toThrow(
        'Sale price must be lower than base price',
      );
      expect(() => validateProductPrices(100, undefined, 100)).toThrow(
        'Wholesale price must be lower than base price',
      );
      expect(() =>
        validateProductPrices(100, undefined, undefined, 101),
      ).toThrow('Cost price cannot be higher than base price');
    });
  });

  describe('validateProductImageCount', () => {
    it('allows up to 20 product images', () => {
      expect(() =>
        validateProductImageCount(Array(20).fill('image.jpg'), 0),
      ).not.toThrow();
      expect(() =>
        validateProductImageCount(Array(15).fill('image.jpg'), 5),
      ).not.toThrow();
    });

    it('rejects more than 20 product images', () => {
      expect(() =>
        validateProductImageCount(Array(20).fill('image.jpg'), 1),
      ).toThrow('A product can have up to 20 images');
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

    it('does not require weight when shipping flags are false booleans or false strings', () => {
      expect(() =>
        validatePhysicalShippingFields({
          is_physical: true,
          is_liquid: false,
          is_big_size: false,
          is_flammable: false,
        }),
      ).not.toThrow();

      expect(() =>
        validatePhysicalShippingFields({
          is_physical: 'true',
          is_liquid: 'false',
          is_big_size: 'false',
          is_flammable: 'false',
        }),
      ).not.toThrow();
    });

    it('requires weight or full dimensions only when restricted flags are enabled', () => {
      expect(() =>
        validatePhysicalShippingFields({
          is_physical: true,
          is_liquid: true,
        }),
      ).toThrow(
        'Liquid, flammable, or big size products require weight or full dimensions',
      );

      expect(() =>
        validatePhysicalShippingFields({
          is_physical: true,
          is_flammable: 'true',
        }),
      ).toThrow(
        'Liquid, flammable, or big size products require weight or full dimensions',
      );
    });

    it('accepts restricted physical products with weight or complete dimensions', () => {
      expect(() =>
        validatePhysicalShippingFields({
          is_physical: true,
          is_big_size: true,
          weight: 1.2,
        }),
      ).not.toThrow();

      expect(() =>
        validatePhysicalShippingFields({
          is_physical: true,
          is_flammable: true,
          length: 10,
          width: 8,
          height: 6,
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
        cost_price: 50,
        variants: [
          {
            id: 'variant-1',
            price: 90,
            wholesale_price: 65,
            cost_price: 45,
          },
        ],
      };

      const publicProduct = serializeProduct(product);
      expect(publicProduct.display_price).toBe(80);
      expect(publicProduct.display_compare_price).toBe(100);
      expect(publicProduct.price_tier).toBe('PUBLIC');
      expect(publicProduct.variants[0].display_price).toBe(90);
      expect(publicProduct).not.toHaveProperty('wholesale_price');
      expect(publicProduct).not.toHaveProperty('cost_price');
      expect(publicProduct.variants[0]).not.toHaveProperty('wholesale_price');
      expect(publicProduct.variants[0]).not.toHaveProperty('cost_price');

      const wholesaleProduct = serializeProduct(product, {
        role: user_role.USER,
        customer_tier: customer_tier.WHOLESALE,
      });
      expect(wholesaleProduct.display_price).toBe(70);
      expect(wholesaleProduct.display_compare_price).toBe(80);
      expect(wholesaleProduct.price_tier).toBe('WHOLESALE');
      expect(wholesaleProduct.variants[0].display_price).toBe(65);
      expect(wholesaleProduct).not.toHaveProperty('wholesale_price');
      expect(wholesaleProduct).not.toHaveProperty('cost_price');
      expect(wholesaleProduct.variants[0]).not.toHaveProperty(
        'wholesale_price',
      );
      expect(wholesaleProduct.variants[0]).not.toHaveProperty('cost_price');

      const adminProduct = serializeProduct(product, {
        role: user_role.ADMIN,
        customer_tier: customer_tier.MEMBER,
      });
      expect(adminProduct.wholesale_price).toBe(70);
      expect(adminProduct.cost_price).toBe(50);
      expect(adminProduct.variants[0].wholesale_price).toBe(65);
      expect(adminProduct.variants[0].cost_price).toBe(45);
    });
  });
});
