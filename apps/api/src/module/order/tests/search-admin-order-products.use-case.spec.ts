import { customer_tier } from '@prisma/client';
import { SearchAdminOrderProductsUseCase } from '../use-cases/search-admin-order-products.use-case';

function buildProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: 'product-id',
    name: 'Gel Polish',
    sku: 'GEL-BASE',
    images: ['gel.jpg'],
    base_price: 100,
    sale_price: 80,
    wholesale_price: 70,
    quantity: 10,
    tax_category_id: 'tax-id',
    tax_category: {
      code: 'STANDARD',
      name: 'VAT',
      rate: 20,
    },
    variants: [
      {
        id: 'variant-direct',
        name: 'Red',
        sku: 'GEL-RED',
        image_url: 'red.jpg',
        attributes: { colour: 'red' },
        price: 90,
        wholesale_price: 60,
        quantity: 4,
      },
      {
        id: 'variant-fallback',
        name: 'Blue',
        sku: 'GEL-BLUE',
        image_url: null,
        attributes: { colour: 'blue' },
        price: 95,
        wholesale_price: null,
        quantity: 6,
      },
    ],
    ...overrides,
  };
}

function buildUseCase(tier: customer_tier, products = [buildProduct()]) {
  const repository = {
    findCustomerForOrder: jest.fn().mockResolvedValue({
      id: 'customer-id',
      customer_tier: tier,
    }),
    searchProducts: jest.fn().mockResolvedValue(products),
  };

  return {
    repository,
    useCase: new SearchAdminOrderProductsUseCase(repository as never),
  };
}

describe('SearchAdminOrderProductsUseCase price book contract', () => {
  it('returns normal and wholesale prices for products and variants', async () => {
    const { useCase } = buildUseCase(customer_tier.MEMBER);

    const result = await useCase.execute('gel', 'customer-id');

    expect(result).toEqual([
      expect.objectContaining({
        product_id: 'product-id',
        variant_id: null,
        unit_price: 80,
        normal_unit_price: 80,
        wholesale_unit_price: 70,
        wholesale_available: true,
      }),
      expect.objectContaining({
        variant_id: 'variant-direct',
        unit_price: 90,
        normal_unit_price: 90,
        wholesale_unit_price: 60,
        wholesale_available: true,
      }),
      expect.objectContaining({
        variant_id: 'variant-fallback',
        unit_price: 95,
        normal_unit_price: 95,
        wholesale_unit_price: 70,
        wholesale_available: true,
      }),
    ]);
  });

  it('keeps unit_price backward-compatible with a wholesale customer', async () => {
    const { useCase } = buildUseCase(customer_tier.WHOLESALE);

    const result = await useCase.execute('gel', 'customer-id');

    expect(result.map((item) => item.unit_price)).toEqual([70, 60, 70]);
  });

  it('falls back to normal pricing when wholesale pricing is unavailable', async () => {
    const { useCase } = buildUseCase(customer_tier.WHOLESALE, [
      buildProduct({
        wholesale_price: 0,
        variants: [
          {
            id: 'variant-id',
            name: 'Red',
            sku: 'GEL-RED',
            image_url: null,
            attributes: {},
            price: 90,
            wholesale_price: 100,
            quantity: 4,
          },
        ],
      }),
    ]);

    const result = await useCase.execute('gel', 'customer-id');

    expect(result).toEqual([
      expect.objectContaining({
        unit_price: 80,
        normal_unit_price: 80,
        wholesale_unit_price: 80,
        wholesale_available: false,
      }),
      expect.objectContaining({
        unit_price: 90,
        normal_unit_price: 90,
        wholesale_unit_price: 90,
        wholesale_available: false,
      }),
    ]);
  });

  it('returns no suggestions for a blank query without reading data', async () => {
    const { repository, useCase } = buildUseCase(customer_tier.MEMBER);

    await expect(useCase.execute('   ', 'customer-id')).resolves.toEqual([]);
    expect(repository.findCustomerForOrder).not.toHaveBeenCalled();
    expect(repository.searchProducts).not.toHaveBeenCalled();
  });
});
