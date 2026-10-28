import { Injectable, Logger } from '@nestjs/common';
import { notification_scope } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { NotificationService } from 'app/module/notification/services/notification.service';
import { ReviewRepository } from '../repositories/review.repository';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class RemoveReviewFromStorefrontUseCase {
  private readonly logger = new Logger(RemoveReviewFromStorefrontUseCase.name);

  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
    private readonly notificationService: NotificationService,
  ) {}

  async execute(reviewId: string) {
    const review =
      await this.reviewRepository.findModerationContextById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (!review.is_approved) {
      return review;
    }

    const updatedReview = await this.reviewRepository.transaction(
      async (tx) => {
        const updatedReview = await this.reviewRepository.update(
          reviewId,
          { is_approved: false },
          tx,
        );

        await this.syncProductReviewStatsUseCase.execute(review.product_id, tx);

        return updatedReview;
      },
    );

    try {
      await this.notifyReviewAuthor(review);
    } catch (error) {
      this.logger.warn(
        `Cannot notify review author for hidden review ${review.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    return updatedReview;
  }

  private async notifyReviewAuthor(
    review: NonNullable<
      Awaited<ReturnType<ReviewRepository['findModerationContextById']>>
    >,
  ) {
    const userId = review.customer.user_id;

    if (!userId) {
      return;
    }

    await this.notificationService.createSystem({
      title: 'Your review was hidden',
      content: `Your review for "${review.product.name}" was hidden after moderation.`,
      type: 'REVIEW_HIDDEN',
      scope: notification_scope.USER,
      target_user_ids: [userId],
      metadata: {
        review_id: review.id,
        product_id: review.product_id,
        product_name: review.product.name,
        product_slug: review.product.slug,
        customer_id: review.customer_id,
      },
    });
  }
}
