import { Injectable } from '@nestjs/common';
import { asset_type } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { AssetsService } from 'app/module/assets/assets.service';
import { ReviewRepository } from '../repositories/review.repository';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class RemoveReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
    private readonly assetsService: AssetsService,
  ) {}

  async execute(reviewId: string) {
    const review = await this.reviewRepository.findById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    const deletedReview = await this.reviewRepository.transaction(
      async (tx) => {
        const deletedReview = await this.reviewRepository.delete(reviewId, tx);

        if (review.is_approved) {
          await this.syncProductReviewStatsUseCase.execute(
            review.product_id,
            tx,
          );
        }

        return deletedReview;
      },
    );

    await Promise.all(
      Array.from(new Set(review.images)).map((url) =>
        this.assetsService.deleteAssetByUrl(url, {
          types: [asset_type.IMAGE, asset_type.THUMBNAIL],
        }),
      ),
    );

    return deletedReview;
  }
}
