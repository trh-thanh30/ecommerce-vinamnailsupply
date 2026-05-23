import { GetShippingQuoteUseCase } from '../use-cases/get-shipping-quote.use-case';

function buildUseCase(settingOverrides: Record<string, unknown> = {}) {
  const shippingRepository = {
    findActiveZones: jest.fn().mockResolvedValue([
      {
        id: 'zone-id',
        code: 'UK_FALLBACK',
        name: 'UK Fallback',
        postcode_pattern: '*',
      },
    ]),
    findRatesForParcelGroup: jest.fn().mockResolvedValue([
      {
        service_id: 'service-id',
        price: 12,
        service: {
          id: 'service-id',
          code: 'MEASURED',
          name: 'Measured Shipping',
          description: null,
          supports_liquid: true,
          supports_flammable: true,
          carrier: {
            id: 'carrier-id',
            code: 'CARRIER',
            name: 'Carrier',
          },
        },
      },
    ]),
  };
  const shippingSettingService = {
    getDefault: jest.fn().mockResolvedValue({
      free_shipping_enabled: true,
      free_shipping_min_order_value: 150,
      regular_shipping_enabled: true,
      regular_shipping_fee: 8,
      regular_free_shipping_min_order_value: 150,
      combine_regular_fee_with_measured: false,
      liquid_shipping_enabled: true,
      liquid_shipping_fee_per_package: 8,
      liquid_units_per_package: 4,
      ...settingOverrides,
    }),
  };

  const useCase = new GetShippingQuoteUseCase(
    shippingRepository as any,
    shippingSettingService as any,
  );

  return { useCase, shippingRepository };
}

const regularItem = {
  quantity: 1,
  product: {
    id: 'regular-product',
    name: 'Regular Product',
    is_physical: true,
    is_liquid: false,
    is_big_size: false,
    is_flammable: false,
    no_free_shipping: false,
  },
};

const noFreeShippingRegularItem = {
  ...regularItem,
  product: {
    ...regularItem.product,
    id: 'no-free-shipping-regular-product',
    no_free_shipping: true,
  },
};

function liquidItem(id: string, quantity: number) {
  return {
    ...regularItem,
    quantity,
    product: {
      ...regularItem.product,
      id,
      is_liquid: true,
    },
  };
}

function bigSizeItem(id = 'big-product', weight?: number) {
  return {
    ...regularItem,
    product: {
      ...regularItem.product,
      id,
      is_big_size: true,
      weight,
    },
  };
}

function flammableItem(id = 'flammable-product', weight?: number) {
  return {
    ...regularItem,
    product: {
      ...regularItem.product,
      id,
      is_flammable: true,
      weight,
    },
  };
}

describe('GetShippingQuoteUseCase regular shipping rule', () => {
  it('uses flat £8 shipping for regular products under £150 without requiring weight', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute('SW1A 1AA', [regularItem], 149);

    expect(result.options).toEqual([
      expect.objectContaining({
        total_price: 8,
        parcel_rates: [],
      }),
    ]);
    expect(result.free_shipping).toMatchObject({
      min_order_value: 150,
      eligible: false,
      applied: false,
      remaining_amount: 1,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('uses configured regular shipping fee and free threshold', async () => {
    const { useCase } = buildUseCase({
      regular_shipping_fee: 6,
      regular_free_shipping_min_order_value: 120,
    });

    const underThreshold = await useCase.execute(
      'SW1A 1AA',
      [regularItem],
      119,
    );
    const atThreshold = await useCase.execute('SW1A 1AA', [regularItem], 120);

    expect(underThreshold.options[0].total_price).toBe(6);
    expect(underThreshold.free_shipping?.remaining_amount).toBe(1);
    expect(atThreshold.options[0].total_price).toBe(0);
    expect(atThreshold.free_shipping?.eligible).toBe(true);
  });

  it('makes regular products free from £150 without requiring weight', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute('SW1A 1AA', [regularItem], 150);

    expect(result.options[0].total_price).toBe(0);
    expect(result.free_shipping).toMatchObject({
      eligible: true,
      applied: true,
      remaining_amount: 0,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('keeps regular shipping fee when a no-free-shipping regular product reaches £150', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [noFreeShippingRegularItem],
      200,
    );

    expect(result.options[0].total_price).toBe(8);
    expect(result.free_shipping).toMatchObject({
      eligible: false,
      applied: false,
      remaining_amount: 0,
      has_excluded_items: true,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('uses package-based shipping for liquid products without requiring weight', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 5)],
      200,
    );

    expect(result.options[0].total_price).toBe(16);
    expect(result.liquid_shipping).toMatchObject({
      units_per_package: 4,
      fee_per_package: 8,
      total_quantity: 5,
      package_count: 2,
      total_fee: 16,
    });
    expect(result.missing_shipping_items).toBeUndefined();
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('charges one liquid package for 1-4 liquid units', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 4)],
      100,
    );

    expect(result.options[0].total_price).toBe(8);
    expect(result.liquid_shipping).toMatchObject({
      total_quantity: 4,
      package_count: 1,
      total_fee: 8,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('charges two liquid packages for 5-8 liquid units', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 5)],
      100,
    );

    expect(result.options[0].total_price).toBe(16);
    expect(result.liquid_shipping).toMatchObject({
      total_quantity: 5,
      package_count: 2,
      total_fee: 16,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('charges only liquid package fee when regular plus liquid reaches £150', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [regularItem, liquidItem('liquid-product', 4)],
      150,
    );

    expect(result.options[0].total_price).toBe(8);
    expect(result.free_shipping).toMatchObject({
      eligible: true,
      applied: true,
    });
    expect(result.liquid_shipping).toMatchObject({
      package_count: 1,
      total_fee: 8,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('adds regular and liquid package fees when regular plus liquid is under £150', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [regularItem, liquidItem('liquid-product', 4)],
      100,
    );

    expect(result.options[0].total_price).toBe(16);
    expect(result.free_shipping).toMatchObject({
      eligible: false,
      applied: false,
      remaining_amount: 50,
    });
    expect(result.liquid_shipping).toMatchObject({
      package_count: 1,
      total_fee: 8,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('adds no-free-shipping regular fee and liquid package fee even when cart reaches £150', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [noFreeShippingRegularItem, liquidItem('liquid-product', 4)],
      150,
    );

    expect(result.options[0].total_price).toBe(16);
    expect(result.free_shipping).toMatchObject({
      eligible: false,
      applied: false,
      remaining_amount: 0,
      has_excluded_items: true,
    });
    expect(result.liquid_shipping).toMatchObject({
      package_count: 1,
      total_fee: 8,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('does not charge liquid fee when liquid package shipping is disabled', async () => {
    const { useCase, shippingRepository } = buildUseCase({
      liquid_shipping_enabled: false,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 10)],
      100,
    );

    expect(result.options[0].total_price).toBe(0);
    expect(result.liquid_shipping).toMatchObject({
      enabled: false,
      total_quantity: 10,
      package_count: 0,
      total_fee: 0,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('requires measured shipping data for big size products', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute('SW1A 1AA', [bigSizeItem()], 200);

    expect(result.options).toEqual([]);
    expect(result.missing_shipping_items).toEqual([
      expect.objectContaining({
        product_id: 'big-product',
        reason: 'MISSING_WEIGHT_OR_DIMENSIONS',
      }),
    ]);
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('requires measured shipping data for flammable products', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute('SW1A 1AA', [flammableItem()], 200);

    expect(result.options).toEqual([]);
    expect(result.missing_shipping_items).toEqual([
      expect.objectContaining({
        product_id: 'flammable-product',
        reason: 'MISSING_WEIGHT_OR_DIMENSIONS',
      }),
    ]);
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('uses weight-based rates for measured products and does not apply £150 free shipping', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [bigSizeItem('big-product', 2)],
      200,
    );

    expect(shippingRepository.findRatesForParcelGroup).toHaveBeenCalledWith({
      zoneId: 'zone-id',
      parcelType: 'SMALL_PARCEL',
      chargeableWeight: 2,
    });
    expect(result.options[0].total_price).toBe(12);
    expect(result.free_shipping).toMatchObject({
      eligible: false,
      applied: false,
    });
  });

  it('uses weight-based rates for flammable products with weight', async () => {
    const { useCase, shippingRepository } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [flammableItem('flammable-product', 2)],
      200,
    );

    expect(shippingRepository.findRatesForParcelGroup).toHaveBeenCalledWith({
      zoneId: 'zone-id',
      parcelType: 'SMALL_PARCEL',
      chargeableWeight: 2,
    });
    expect(result.options[0].total_price).toBe(12);
    expect(result.restricted_goods).toMatchObject({
      contains_flammable: true,
    });
  });

  it('uses only measured shipping for regular plus big size when combine regular fee is disabled', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [regularItem, bigSizeItem('big-product', 2)],
      100,
    );

    expect(result.options[0].total_price).toBe(12);
  });

  it('adds configured regular fee to measured shipping for mixed carts when enabled', async () => {
    const { useCase } = buildUseCase({
      combine_regular_fee_with_measured: true,
      regular_shipping_fee: 6,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [regularItem, bigSizeItem('big-product', 2)],
      100,
    );

    expect(result.options[0].total_price).toBe(18);
  });

  it('adds default regular fee to measured shipping for mixed carts when enabled', async () => {
    const { useCase } = buildUseCase({
      combine_regular_fee_with_measured: true,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [regularItem, bigSizeItem('big-product', 2)],
      100,
    );

    expect(result.options[0].total_price).toBe(20);
  });

  it('adds liquid package fee to measured shipping', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 4), bigSizeItem('big-product', 2)],
      100,
    );

    expect(result.options[0].total_price).toBe(20);
    expect(result.liquid_shipping).toMatchObject({
      package_count: 1,
      total_fee: 8,
    });
  });

  it('adds regular, liquid, and measured shipping when mixed cart combine is enabled under £150', async () => {
    const { useCase } = buildUseCase({
      combine_regular_fee_with_measured: true,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [
        regularItem,
        liquidItem('liquid-product', 4),
        bigSizeItem('big-product', 2),
      ],
      100,
    );

    expect(result.options[0].total_price).toBe(28);
  });

  it('adds liquid and measured shipping but not regular fee when mixed cart combine is disabled under £150', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [
        regularItem,
        liquidItem('liquid-product', 4),
        bigSizeItem('big-product', 2),
      ],
      100,
    );

    expect(result.options[0].total_price).toBe(20);
    expect(result.free_shipping).toMatchObject({
      eligible: false,
      applied: false,
    });
  });

  it('adds liquid and measured shipping while regular is free when full mixed cart reaches £150', async () => {
    const { useCase } = buildUseCase({
      combine_regular_fee_with_measured: true,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [
        regularItem,
        liquidItem('liquid-product', 4),
        bigSizeItem('big-product', 2),
      ],
      150,
    );

    expect(result.options[0].total_price).toBe(20);
    expect(result.liquid_shipping).toMatchObject({
      package_count: 1,
      total_fee: 8,
    });
  });

  it('uses configured liquid package size and fee', async () => {
    const { useCase, shippingRepository } = buildUseCase({
      liquid_units_per_package: 6,
      liquid_shipping_fee_per_package: 10,
    });

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product', 7)],
      100,
    );

    expect(result.options[0].total_price).toBe(20);
    expect(result.liquid_shipping).toMatchObject({
      units_per_package: 6,
      fee_per_package: 10,
      total_quantity: 7,
      package_count: 2,
      total_fee: 20,
    });
    expect(shippingRepository.findRatesForParcelGroup).not.toHaveBeenCalled();
  });

  it('groups liquid quantity across products before calculating package fee', async () => {
    const { useCase } = buildUseCase();

    const result = await useCase.execute(
      'SW1A 1AA',
      [liquidItem('liquid-product-a', 2), liquidItem('liquid-product-b', 2)],
      100,
    );

    expect(result.liquid_shipping).toMatchObject({
      total_quantity: 4,
      package_count: 1,
      total_fee: 8,
    });
    expect(result.options[0].total_price).toBe(8);
  });
});
