import { ProductRepository } from '../../repositories/product.repository';
import { GetPopularProductsUseCase } from '../get-popular-products.use-case';

describe('GetPopularProductsUseCase', () => {
  it('returns up to 30 unique popular product and category suggestions', async () => {
    const popularProducts = Array.from({ length: 20 }, (_, index) => ({
      name: `Product ${index + 1}`,
      category_name: `Category ${index + 1}`,
    }));
    const findPopularSuggestions = jest.fn().mockResolvedValue(popularProducts);
    const productRepository = {
      findPopularSuggestions,
    } as unknown as ProductRepository;

    const suggestions = await new GetPopularProductsUseCase(
      productRepository,
    ).execute();

    expect(findPopularSuggestions).toHaveBeenCalledTimes(1);
    expect(suggestions).toHaveLength(30);
    expect(suggestions.slice(0, 4)).toEqual([
      'Product 1',
      'Category 1',
      'Product 2',
      'Category 2',
    ]);
  });
});
