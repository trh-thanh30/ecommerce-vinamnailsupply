import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ProductRepository } from '../repositories/product.repository';

@Injectable()
export class GetProductStatsUseCase {
  constructor(private readonly productRepository: ProductRepository) {}

  async execute(id: string) {
    const product = await this.productRepository.findStatsProduct(id);

    if (!product || product.is_deleted) {
      throw new NotFoundError('Product not found');
    }

    let stock_level = product.quantity || 0;
    product.variants.forEach((variant) => {
      stock_level += variant.quantity || 0;
    });

    const [orderItems, reviews] = await Promise.all([
      this.productRepository.aggregateOrderItems(id),
      this.productRepository.aggregateApprovedReviews(id),
    ]);

    return {
      view_count: product.view_count,
      sold_count: orderItems._sum.quantity || 0,
      total_revenue: Number(orderItems._sum.total_price || 0),
      stock_level,
      avg_rating: reviews._avg.rating || 0,
      total_reviews: reviews._count.id,
    };
  }
}
