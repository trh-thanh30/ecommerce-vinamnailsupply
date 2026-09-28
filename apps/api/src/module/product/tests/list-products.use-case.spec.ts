import { ListProductsUseCase } from '../use-cases/list-products.use-case';

describe('ListProductsUseCase', () => {
  it('sorts best sellers by sold count, then view count', async () => {
    const repository = {
      list: jest.fn().mockResolvedValue([[], 0]),
      aggregatePriceRange: jest
        .fn()
        .mockResolvedValue({ _max: { base_price: null } }),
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
});
