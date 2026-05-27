import {
  validatePhysicalShippingFields,
  validateProductPrices,
} from '../use-cases/product-business-rules';

describe('product business rules', () => {
  describe('validateProductPrices', () => {
    it('allows valid pricing tiers', () => {
      expect(() => validateProductPrices(100, 80, 70, 50)).not.toThrow();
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

  describe('validatePhysicalShippingFields', () => {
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
  });
});
