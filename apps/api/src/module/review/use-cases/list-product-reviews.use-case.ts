import { Injectable } from '@nestjs/common';
import {
  ReviewRepository,
  ReviewSortField,
} from '../repository/review.repository';
import { ReviewAssetService } from './review-asset.service';

@Injectable()
export class ListProductReviewsUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
  ) {}

  async execute(
    productId: string,
    page = 1,
    limit = 10,
    filters?: {
      rating?: number;
      sort_by?: ReviewSortField;
      sort?: 'asc' | 'desc';
    },
  ) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, limit);
    const skip = (safePage - 1) * safeLimit;
    const [total, items] = await this.reviewRepository.listApprovedByProduct({
      productId,
      skip,
      take: safeLimit,
      filters,
    });

    return {
      items: items.map((review) =>
        this.reviewAssetService.enrichReviewImages(review),
      ),
      meta: {
        total,
        page: safePage,
        last_page: Math.ceil(total / safeLimit),
      },
    };
  }
}
