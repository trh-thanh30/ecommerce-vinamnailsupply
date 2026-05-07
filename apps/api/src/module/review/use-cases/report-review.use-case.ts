import { Injectable } from '@nestjs/common';
import { User, notification_scope, user_role } from '@prisma/client';
import { NotFoundError } from 'app/common/response';
import { CreateSystemNotificationUseCase } from 'app/module/notification/use-cases/create-system-notification.use-case';
import { ReportReviewDto } from '../dto/report-review.dto';
import { ReviewRepository } from '../repository/review.repository';

@Injectable()
export class ReportReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly createSystemNotificationUseCase: CreateSystemNotificationUseCase,
  ) {}

  async execute(reviewId: string, reporter: User, dto: ReportReviewDto) {
    const review = await this.reviewRepository.findForReport(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    const notification = await this.createSystemNotificationUseCase.execute({
      title: 'Review reported',
      content: this.buildNotificationContent(review, dto),
      type: 'REVIEW_REPORTED',
      scope: notification_scope.ROLE,
      target_roles: [user_role.ADMIN],
      metadata: {
        review_id: review.id,
        product_id: review.product_id,
        product_name: review.product.name,
        product_slug: review.product.slug,
        review_author_customer_id: review.customer_id,
        review_author_username: review.customer.username,
        reporter_user_id: reporter.id,
        reporter_email: reporter.email,
        reason: dto.reason,
        description: dto.description ?? null,
      },
    });

    return {
      reported: true,
      notification_id: notification.id,
    };
  }

  private buildNotificationContent(
    review: Awaited<ReturnType<ReviewRepository['findForReport']>>,
    dto: ReportReviewDto,
  ) {
    if (!review) {
      return '';
    }

    const detail = dto.description ? ` Detail: ${dto.description}` : '';
    const reviewTitle = review.title ? ` "${review.title}"` : '';

    return `A customer reported review${reviewTitle} on product "${review.product.name}" for ${dto.reason}.${detail}`;
  }
}
