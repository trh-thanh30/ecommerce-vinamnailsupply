import { BadRequestError } from 'app/common/response';
import { CalculateAdminOrderShippingUseCase } from '../use-cases/calculate-admin-order-shipping.use-case';

describe('CalculateAdminOrderShippingUseCase', () => {
  const product = {
    id: '83e06710-6ea1-4f5e-a8f3-6daa201b1027',
    name: 'Test Product',
    weight: 1.2,
    length: 10,
    width: 8,
    height: 6,
    parcel_type: 'SMALL_PARCEL',
    is_physical: true,
    is_liquid: false,
    is_big_size: false,
    is_flammable: false,
    no_free_shipping: false,
    variants: [
      {
        id: 'e4c5b78e-823f-4796-b5fc-1fb842fc63d4',
        weight: 1.5,
        length: 12,
        width: 9,
        height: 7,
      },
    ],
  };

  function buildUseCase({
    products = [product],
    shippingQuote = {
      options: [
        {
          service: {
            id: 'regular-flat',
            code: 'REGULAR_FLAT',
            name: 'Standard Delivery',
            description: null,
          },
          carrier: { id: 'regular', code: 'REGULAR', name: 'Regular' },
          total_price: 6.5,
          parcel_rates: [
            { parcel_type: 'SMALL_PARCEL', chargeable_weight: 1.5, price: 6.5 },
          ],
        },
      ],
    },
  } = {}) {
    const orderRepository = {
      findAdminOrderProducts: jest.fn().mockResolvedValue(products),
    };
    const shippingService = {
      getShippingQuote: jest.fn().mockResolvedValue(shippingQuote),
    };

    return {
      useCase: new CalculateAdminOrderShippingUseCase(
        orderRepository as never,
        shippingService as never,
      ),
      shippingService,
    };
  }

  it('uses the shared shipping engine with product and variant measurement data', async () => {
    const { useCase, shippingService } = buildUseCase();

    const quote = await useCase.execute({
      address_line1: '1 Test Street',
      city: 'London',
      postal_code: 'SW1A 1AA',
      country: 'United Kingdom',
      shipping_address: '1 Test Street, London, United Kingdom',
      items: [
        {
          product_id: product.id,
          variant_id: product.variants[0].id,
          quantity: 2,
          unit_price: 20,
        },
      ],
    });

    expect(shippingService.getShippingQuote).toHaveBeenCalledWith(
      'SW1A 1AA',
      [
        {
          quantity: 2,
          product: {
            id: product.id,
            name: product.name,
            is_physical: true,
            weight: 1.2,
            length: 10,
            width: 8,
            height: 6,
            parcel_type: 'SMALL_PARCEL',
            is_liquid: false,
            is_big_size: false,
            is_flammable: false,
            no_free_shipping: false,
          },
          variant: {
            id: product.variants[0].id,
            weight: 1.5,
            length: 12,
            width: 9,
            height: 7,
          },
        },
      ],
      40,
    );
    expect(quote).toEqual({
      shipping_fee: 6.5,
      currency: 'GBP',
      method: 'Standard Delivery',
      source: 'CALCULATED',
      breakdown: [{ label: 'Small Parcel', amount: 6.5 }],
      warnings: [],
    });
  });

  it('returns zero shipping when all items are non-physical', async () => {
    const { useCase } = buildUseCase({
      products: [{ ...product, is_physical: false, variants: [] }],
      shippingQuote: { options: [] },
    });

    const quote = await useCase.execute({
      address_line1: '1 Test Street',
      city: 'London',
      postal_code: 'SW1A 1AA',
      country: 'United Kingdom',
      shipping_address: '1 Test Street, London, United Kingdom',
      items: [
        {
          product_id: product.id,
          variant_id: null,
          quantity: 1,
          unit_price: 20,
        },
      ],
    });

    expect(quote.shipping_fee).toBe(0);
    expect(quote.method).toBe('No shipping required');
  });

  it('rejects quotes when shared shipping engine reports missing measurements', async () => {
    const { useCase } = buildUseCase({
      shippingQuote: {
        options: [],
        missing_shipping_items: [
          {
            product_id: product.id,
            variant_id: null,
            name: product.name,
            reason: 'MISSING_WEIGHT_OR_DIMENSIONS',
          },
        ],
      },
    });

    await expect(
      useCase.execute({
        address_line1: '1 Test Street',
        city: 'London',
        postal_code: 'SW1A 1AA',
        country: 'United Kingdom',
        shipping_address: '1 Test Street, London, United Kingdom',
        items: [
          {
            product_id: product.id,
            variant_id: null,
            quantity: 1,
            unit_price: 20,
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
