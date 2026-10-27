import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import {
  ReviewDbClient,
  ReviewRepository,
} from '../repositories/review.repository';

@Injectable()
export class SyncProductReviewStatsUseCase {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  async execute(productId: string, db: ReviewDbClient) {
    const product = await this.reviewRepository.findProductById(productId, db);

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const [reviewAggregate, reviewBreakdown] = await Promise.all([
      this.reviewRepository.aggregateApprovedReviews(productId, db),
      this.reviewRepository.groupApprovedReviewsByRating(productId, db),
    ]);

    const ratingCountMap = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const item of reviewBreakdown) {
      if (item.rating >= 1 && item.rating <= 5) {
        ratingCountMap[item.rating as keyof typeof ratingCountMap] =
          item._count.rating;
      }
    }

    await this.reviewRepository.updateProductReviewStats(
      productId,
      {
        avg_rating: reviewAggregate._avg.rating ?? 0,
        review_count: reviewAggregate._count.id,
        rating_1_count: ratingCountMap[1],
        rating_2_count: ratingCountMap[2],
        rating_3_count: ratingCountMap[3],
        rating_4_count: ratingCountMap[4],
        rating_5_count: ratingCountMap[5],
      },
      db,
    );
  }
}
