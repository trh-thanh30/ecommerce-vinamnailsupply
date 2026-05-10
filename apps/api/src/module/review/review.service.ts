import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { CreateReviewDto } from './dto/create-review.dto';
import { ListAdminReviewsDto } from './dto/list-admin-reviews.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ApproveReviewUseCase } from './use-cases/approve-review.use-case';
import { CanReviewUseCase } from './use-cases/can-review.use-case';
import { CreateReviewUseCase } from './use-cases/create-review.use-case';
import { GetAdminReviewUseCase } from './use-cases/get-admin-review.use-case';
import { GetReviewStatsUseCase } from './use-cases/get-review-stats.use-case';
import { ListAdminReviewsUseCase } from './use-cases/list-admin-reviews.use-case';
import { ListProductReviewsUseCase } from './use-cases/list-product-reviews.use-case';
import { RemoveReviewFromStorefrontUseCase } from './use-cases/remove-review-from-storefront.use-case';
import { RemoveReviewUseCase } from './use-cases/remove-review.use-case';
import { UpdateReviewUseCase } from './use-cases/update-review.use-case';

@Injectable()
export class ReviewService {
  constructor(
    private readonly canReviewUseCase: CanReviewUseCase,
    private readonly createReviewUseCase: CreateReviewUseCase,
    private readonly updateReviewUseCase: UpdateReviewUseCase,
    private readonly approveReviewUseCase: ApproveReviewUseCase,
    private readonly listProductReviewsUseCase: ListProductReviewsUseCase,
    private readonly getReviewStatsUseCase: GetReviewStatsUseCase,
    private readonly removeReviewUseCase: RemoveReviewUseCase,
    private readonly removeReviewFromStorefrontUseCase: RemoveReviewFromStorefrontUseCase,
    private readonly listAdminReviewsUseCase: ListAdminReviewsUseCase,
    private readonly getAdminReviewUseCase: GetAdminReviewUseCase,
  ) {}

  canReview(customerId: string, orderItemId: string) {
    return this.canReviewUseCase.execute(customerId, orderItemId);
  }

  create(
    customerId: string,
    user: User,
    dto: CreateReviewDto,
    files?: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.createReviewUseCase.execute(customerId, user, dto, files);
  }

  update(
    customerId: string,
    user: User,
    reviewId: string,
    dto: UpdateReviewDto,
    files?: {
      images?: Express.Multer.File[];
    },
  ) {
    return this.updateReviewUseCase.execute(
      customerId,
      user,
      reviewId,
      dto,
      files,
    );
  }

  approve(reviewId: string) {
    return this.approveReviewUseCase.execute(reviewId);
  }

  findByProduct(
    productId: string,
    page = 1,
    limit = 10,
    filters?: {
      rating?: number;
      sort_by?: 'created_at' | 'rating';
      sort?: 'asc' | 'desc';
    },
    currentUserId?: string,
  ) {
    return this.listProductReviewsUseCase.execute(
      productId,
      page,
      limit,
      filters,
      currentUserId,
    );
  }

  getStats(productId: string) {
    return this.getReviewStatsUseCase.execute(productId);
  }

  remove(reviewId: string) {
    return this.removeReviewUseCase.execute(reviewId);
  }

  removeFromStorefront(reviewId: string) {
    return this.removeReviewFromStorefrontUseCase.execute(reviewId);
  }

  findAllAdmin(query: ListAdminReviewsDto) {
    return this.listAdminReviewsUseCase.execute(query);
  }

  findOneAdmin(reviewId: string) {
    return this.getAdminReviewUseCase.execute(reviewId);
  }
}
