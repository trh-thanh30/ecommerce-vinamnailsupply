import { Injectable } from '@nestjs/common';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { ReviewRepository } from '../repositories/review.repository';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class ApproveReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
  ) {}

  async execute(reviewId: string) {
    const review = await this.reviewRepository.findById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.is_approved) {
      throw new BadRequestError('Review already approved');
    }

    return await this.reviewRepository.transaction(async (tx) => {
      const updatedReview = await this.reviewRepository.update(
        reviewId,
        { is_approved: true },
        tx,
      );

      await this.syncProductReviewStatsUseCase.execute(review.product_id, tx);

      return updatedReview;
    });
  }
}
