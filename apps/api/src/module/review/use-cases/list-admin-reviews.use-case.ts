import { Injectable } from '@nestjs/common';
import { ListAdminReviewsDto } from '../dto/list-admin-reviews.dto';
import { ReviewRepository } from '../repositories/review.repository';
import { ReviewAssetService } from './review-asset.service';

@Injectable()
export class ListAdminReviewsUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
  ) {}

  async execute(query: ListAdminReviewsDto) {
    const safePage = Math.max(1, query.page);
    const safeLimit = Math.max(1, query.limit);
    const skip = (safePage - 1) * safeLimit;
    const [items, total] = await this.reviewRepository.listAdmin({
      skip,
      take: safeLimit,
      filters: {
        q: query.q,
        rating: query.rating,
        is_approved: query.is_approved,
        is_verified: query.is_verified,
        product_id: query.product_id,
        customer_id: query.customer_id,
        sort_by: query.sort_by,
        sort: query.sort,
      },
    });

    return {
      items: items.map((review) =>
        this.reviewAssetService.enrichReviewImages(review),
      ),
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        last_page: Math.ceil(total / safeLimit),
      },
    };
  }
}
