import { Injectable } from '@nestjs/common';
import { Prisma, User, notification_scope, user_role } from '@prisma/client';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { CreateSystemNotificationUseCase } from 'app/module/notification/use-cases/create-system-notification.use-case';
import { CreateReviewReportDto } from '../dto/create-review-report.dto';
import { ReviewReportRepository } from '../repositories/review-report.repository';

@Injectable()
export class CreateReviewReportUseCase {
  constructor(
    private readonly reviewReportRepository: ReviewReportRepository,
    private readonly createSystemNotificationUseCase: CreateSystemNotificationUseCase,
  ) {}

  async execute(reviewId: string, reporter: User, dto: CreateReviewReportDto) {
    const review =
      await this.reviewReportRepository.findReviewContext(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.customer.user_id === reporter.id) {
      throw new ForbiddenError('Cannot report your own review');
    }

    try {
      const report = await this.reviewReportRepository.create({
        review_id: reviewId,
        reporter_user_id: reporter.id,
        reason: dto.reason,
        description: dto.description,
      });

      const notification = await this.createSystemNotificationUseCase.execute({
        title: 'Review reported',
        content: this.buildNotificationContent(review, dto),
        type: 'REVIEW_REPORTED',
        scope: notification_scope.ROLE,
        target_roles: [user_role.ADMIN],
        metadata: {
          review_report_id: report.id,
          review_id: review.id,
          product_id: review.product_id,
          product_name: review.product.name,
          product_slug: review.product.slug,
          review_author_customer_id: review.customer_id,
          review_author_username: review.customer.username,
          reporter_user_id: reporter.id,
          reporter_email: reporter.email,
          reason: dto.reason,
        },
      });

      return {
        reported: true,
        report,
        notification_id: notification.id,
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictError('Review already has a pending report');
      }

      throw error;
    }
  }

  private buildNotificationContent(
    review: Awaited<ReturnType<ReviewReportRepository['findReviewContext']>>,
    dto: CreateReviewReportDto,
  ) {
    if (!review) {
      return '';
    }

    const detail = dto.description ? ` Detail: ${dto.description}` : '';
    const reviewTitle = review.title ? ` "${review.title}"` : '';

    return `A customer reported review${reviewTitle} on product "${review.product.name}" for ${dto.reason}.${detail}`;
  }
}
