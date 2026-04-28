import { Injectable } from '@nestjs/common';
import { ProductRepository } from '../repository/product.repository';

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

    return Array.from(suggestions).slice(0, 10);
  }
}
