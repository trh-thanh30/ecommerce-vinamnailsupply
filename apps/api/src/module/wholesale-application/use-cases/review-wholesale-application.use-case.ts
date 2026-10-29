import { Injectable } from '@nestjs/common';
import {
  type User,
  customer_tier,
  wholesale_application_status,
} from '@prisma/client';
import { BadRequestError, NotFoundError } from 'common/response';
import { ReviewWholesaleApplicationDto } from '../dto/review-wholesale-application.dto';
import { WholesaleApplicationRepository } from '../repositories/wholesale-application.repository';

@Injectable()
export class ReviewWholesaleApplicationUseCase {
  constructor(
    private readonly wholesaleApplicationRepository: WholesaleApplicationRepository,
  ) {}

  async execute(
    id: string,
    admin: Pick<User, 'id'>,
    status: Extract<wholesale_application_status, 'APPROVED' | 'REJECTED'>,
    dto: ReviewWholesaleApplicationDto,
  ) {
    return this.wholesaleApplicationRepository.transaction(async (tx) => {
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
    });
  }
}
