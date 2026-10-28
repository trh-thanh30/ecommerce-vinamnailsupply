import { Injectable } from '@nestjs/common';
import { ProductRepository } from '../repositories/product.repository';

const POPULAR_SUGGESTION_LIMIT = 30;

@Injectable()
export class GetPopularProductsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute() {
    const topProducts = await this.productRepository.findPopularSuggestions();
    const suggestions = new Set<string>();

    topProducts.forEach((product) => {
      if (product.name) suggestions.add(product.name);
      if (product.category_name) suggestions.add(product.category_name);
    });

    return Array.from(suggestions).slice(0, POPULAR_SUGGESTION_LIMIT);
  }
}
