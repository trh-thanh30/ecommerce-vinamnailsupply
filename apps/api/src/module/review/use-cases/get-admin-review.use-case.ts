import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ReviewRepository } from '../repositories/review.repository';
import { ReviewAssetService } from './review-asset.service';

@Injectable()
export class GetAdminReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
  ) {}

  async execute(reviewId: string) {
    const review = await this.reviewRepository.findAdminById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    return this.reviewAssetService.enrichReviewImages(review);
  }
}
