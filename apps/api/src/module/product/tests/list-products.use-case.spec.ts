import { customer_tier, user_role } from '@prisma/client';
import { ListProductsUseCase } from '../use-cases/list-products.use-case';

describe('ListProductsUseCase', () => {
  it('sorts best sellers by sold count, then view count', async () => {
    const repository = {
      list: jest.fn().mockResolvedValue([[], 0]),
      findPricingCandidates: jest.fn().mockResolvedValue([]),
      findProductsByIdsForList: jest.fn().mockResolvedValue([]),
    };
    const useCase = new ListProductsUseCase(repository as never);

    await useCase.execute({
      where: {},
      skip: 0,
      take: 20,
      orderBy: [{ sold_count: 'desc' }],
    });

    expect(repository.list).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { sold_count: 'desc' },
          { view_count: 'desc' },
          { id: 'desc' },
        ],
      }),
    );
  });

  it('filters and sorts wholesale products by the price shown on cards', async () => {
    const products = [
      {
        id: 'public-70',
        base_price: 70,
        sale_price: null,
        wholesale_price: null,
        variants: [],
      },
      {
        id: 'wholesale-60',
        base_price: 90,
        sale_price: null,
        wholesale_price: 60,
        variants: [],
      },
    ];
    const repository = {
      list: jest.fn(),
      findPricingCandidates: jest.fn().mockResolvedValue(products),
      findProductsByIdsForList: jest
        .fn()
        .mockResolvedValue([...products].reverse()),
    };
    const useCase = new ListProductsUseCase(repository as never);

    const result = await useCase.execute(
      {
        where: { base_price: { lte: 70 } },
        skip: 0,
        take: 20,
        orderBy: [{ base_price: 'asc' }],
      },
      { role: user_role.USER, customer_tier: customer_tier.WHOLESALE },
    );

    expect(result.data.map(({ id }) => id)).toEqual([
      'wholesale-60',
      'public-70',
    ]);
    expect(result.meta.priceRange).toEqual({ min: 0, max: 70 });
    expect(repository.list).not.toHaveBeenCalled();
  });
});
