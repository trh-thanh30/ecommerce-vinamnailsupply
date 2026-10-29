import { Injectable, Logger } from '@nestjs/common';
import {
  type User,
  customer_tier,
  notification_scope,
  wholesale_application_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'common/response';
import { EmailService } from 'app/module/email/email.service';
import { CreateSystemNotificationUseCase } from 'app/module/notification/use-cases/create-system-notification.use-case';
import { ReviewWholesaleApplicationDto } from '../dto/review-wholesale-application.dto';
import { WholesaleApplicationRepository } from '../repositories/wholesale-application.repository';

@Injectable()
export class ReviewWholesaleApplicationUseCase {
  private readonly logger = new Logger(ReviewWholesaleApplicationUseCase.name);

  constructor(
    private readonly wholesaleApplicationRepository: WholesaleApplicationRepository,
    private readonly emailService: EmailService,
    private readonly createSystemNotificationUseCase: CreateSystemNotificationUseCase,
  ) {}

  async execute(
    id: string,
    admin: Pick<User, 'id'>,
    status: Extract<wholesale_application_status, 'APPROVED' | 'REJECTED'>,
    dto: ReviewWholesaleApplicationDto,
  ) {
    const application = await this.wholesaleApplicationRepository.transaction(
      async (tx) => {
        const application = await this.wholesaleApplicationRepository.findById(
          id,
          tx,
        );

        if (!application) {
          throw new NotFoundError('Wholesale application not found');
        }

        if (application.status !== 'PENDING') {
          throw new BadRequestError(
            'Wholesale application has already been reviewed',
          );
        }

        if (
          status === wholesale_application_status.APPROVED &&
          application.customer_id
        ) {
          await tx.customer.update({
            where: { id: application.customer_id },
            data: { customer_tier: customer_tier.WHOLESALE },
          });
        }

        return this.wholesaleApplicationRepository.update(
          id,
          {
            status,
            reviewed_by_id: admin.id,
            reviewed_at: new Date(),
            admin_note: dto.admin_note,
          },
          tx,
        );
      },
    );

    const approved = status === wholesale_application_status.APPROVED;
    const subject = approved
      ? 'Your wholesale application has been approved'
      : 'Your wholesale application update';
    const messages = [
      this.emailService.sendJob({
        to: application.email,
        template: 'wholesale-application-reviewed',
        idempotencyKey: `wholesale-review:${application.id}:${status}`,
        context: {
          subject,
          fullName: application.full_name,
          businessName: application.business_name,
          approved,
          hasCustomer: Boolean(application.customer_id),
        },
      }),
    ];
    const userId = application.customer?.user_id;
    if (userId) {
      messages.push(
        this.createSystemNotificationUseCase
          .execute({
            title: approved
              ? 'Wholesale application approved'
              : 'Wholesale application not approved',
            content: approved
              ? `Your wholesale application for ${application.business_name} has been approved.`
              : `Your wholesale application for ${application.business_name} has not been approved. Please contact us if you have any questions.`,
            type: `WHOLESALE_APPLICATION_${status}`,
            scope: notification_scope.USER,
            target_user_ids: [userId],
            metadata: { wholesale_application_id: application.id, status },
          })
          .then(() => undefined),
      );
    }
    const outcomes = await Promise.allSettled(messages);
    outcomes.forEach((outcome, index) => {
      if (outcome.status === 'rejected') {
        this.logger.warn(
          `Wholesale review ${index === 0 ? 'email' : 'notification'} failed for application ${application.id}`,
        );
      }
    });
    return application;
  }
}
