import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ReviewRepository } from '../repository/review.repository';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class RemoveReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
  ) {}

  async execute(reviewId: string) {
    const review = await this.reviewRepository.findById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    return await this.reviewRepository.transaction(async (tx) => {
      const deletedReview = await this.reviewRepository.delete(reviewId, tx);

      if (review.is_approved) {
        await this.syncProductReviewStatsUseCase.execute(review.product_id, tx);
      }

      return deletedReview;
    });
  }
}
