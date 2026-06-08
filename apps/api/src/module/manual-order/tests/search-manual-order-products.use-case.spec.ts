import { Prisma, customer_tier } from '@prisma/client';
import { SearchManualOrderProductsUseCase } from '../use-cases/search-manual-order-products.use-case';
import { buildCustomer } from './manual-order-test-helpers';

function buildProduct() {
  return {
    id: 'product-1',
    name: 'Gel Polish',
    sku: 'GP-BASE',
    images: ['gel.jpg'],
    base_price: new Prisma.Decimal(20),
    sale_price: new Prisma.Decimal(18),
    wholesale_price: new Prisma.Decimal(12),
    quantity: 5,
    tax_category_id: 'tax-1',
    tax_category: {
      code: 'VAT20',
      name: 'VAT',
      rate: new Prisma.Decimal(20),
    },
    variants: [
      {
        id: 'variant-1',
        name: 'Red',
        sku: 'GP-RED',
        image_url: null,
        attributes: { color: 'red' },
        price: new Prisma.Decimal(22),
        wholesale_price: new Prisma.Decimal(14),
        quantity: 3,
      },
    ],
  };
}

describe('SearchManualOrderProductsUseCase', () => {
  it('returns no suggestions for blank query', async () => {
    const repository = { searchProducts: jest.fn() };

    await expect(
      new SearchManualOrderProductsUseCase(repository as any).execute('  '),
    ).resolves.toEqual([]);
    expect(repository.searchProducts).not.toHaveBeenCalled();
  });

  it('returns base product and variant options priced by customer tier', async () => {
    const repository = {
      findCustomer: jest
        .fn()
        .mockResolvedValue(
          buildCustomer({ customer_tier: customer_tier.WHOLESALE }),
        ),
      searchProducts: jest.fn().mockResolvedValue([buildProduct()]),
    };

    const result = await new SearchManualOrderProductsUseCase(
      repository as any,
    ).execute('gel', 'customer-1', 8);

    expect(repository.findCustomer).toHaveBeenCalledWith('customer-1');
    expect(result).toEqual([
      expect.objectContaining({
        product_id: 'product-1',
        variant_id: null,
        label: 'Gel Polish',
        unit_price: 12,
        tax_rate: 20,
      }),
      expect.objectContaining({
        product_id: 'product-1',
        variant_id: 'variant-1',
        label: 'Gel Polish - Red',
        unit_price: 14,
      }),
    ]);
  });
});
