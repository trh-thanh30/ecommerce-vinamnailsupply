import {
  mapVariantOptions,
  validateVariantPrices,
} from '../use-cases/product-variant-business-rules';

describe('product variant business rules', () => {
  it('accepts valid variant prices', () => {
    expect(() => validateVariantPrices(100, 80, 70)).not.toThrow();
  });

  it('rejects invalid variant price combinations', () => {
    expect(() => validateVariantPrices(-1)).toThrow(
      'Variant price must be at least 0',
    );
    expect(() => validateVariantPrices(100, 100)).toThrow(
      'Variant wholesale price must be lower than variant price',
    );
    expect(() => validateVariantPrices(100, undefined, 101)).toThrow(
      'Variant cost price cannot be higher than variant price',
    );
  });

  it('maps option array into attributes and ignores incomplete options', () => {
    expect(
      mapVariantOptions([
        { name: 'Color', value: 'Blue' },
        { name: 'Size', value: 'M' },
        { name: '', value: 'ignored' },
        { name: 'Material', value: '' },
      ]),
    ).toEqual({ Color: 'Blue', Size: 'M' });

    expect(mapVariantOptions()).toEqual({});
  });
});
