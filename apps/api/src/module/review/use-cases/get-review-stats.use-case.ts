import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ReviewRepository } from '../repository/review.repository';

@Injectable()
export class GetReviewStatsUseCase {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(productId: string) {
    const product =
      await this.reviewRepository.findProductReviewStats(productId);

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    return product;
  }
}
