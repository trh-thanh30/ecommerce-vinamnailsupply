import { Injectable } from '@nestjs/common';
import {
  ReviewRepository,
  ReviewSortField,
} from '../repositories/review.repository';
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
    currentUserId?: string,
  ) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, limit);
    const skip = (safePage - 1) * safeLimit;
    const [total, items] = await this.reviewRepository.listApprovedByProduct({
      productId,
      skip,
      take: safeLimit,
      filters,
      currentUserId,
    });

    return {
      items: items.map((review) => {
        const enrichedReview =
          this.reviewAssetService.enrichReviewImages(review);
        const { reports, ...reviewPayload } =
          enrichedReview as typeof enrichedReview & {
            reports?: { id: string }[];
          };
        const isMine = currentUserId
          ? reviewPayload.customer?.user_id === currentUserId
          : false;

        return {
          ...reviewPayload,
          customer: reviewPayload.customer
            ? { username: reviewPayload.customer.username }
            : reviewPayload.customer,
          has_pending_report_by_me: Boolean(reports?.length),
          is_mine: isMine,
        };
      }),
      meta: {
        total,
        page: safePage,
        last_page: Math.ceil(total / safeLimit),
      },
    };
  }
}
