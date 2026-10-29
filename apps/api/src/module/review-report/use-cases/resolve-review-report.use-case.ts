import { Injectable } from '@nestjs/common';
import { User, review_report_status } from '@prisma/client';
import { BadRequestError, NotFoundError } from 'app/common/response';
import { ResolveReviewReportDto } from '../dto/resolve-review-report.dto';
import { ReviewReportRepository } from '../repositories/review-report.repository';

@Injectable()
export class ResolveReviewReportUseCase {
  constructor(
    private readonly reviewReportRepository: ReviewReportRepository,
  ) {}

  async execute(
    reportId: string,
    admin: Pick<User, 'id'>,
    status: review_report_status,
    dto: ResolveReviewReportDto,
  ) {
    const report = await this.reviewReportRepository.findById(reportId);

    if (!report) {
      throw new NotFoundError('Review report not found');
    }

    if (report.status !== review_report_status.PENDING) {
      throw new BadRequestError('Review report already resolved');
    }

    return this.reviewReportRepository.update(reportId, {
      status,
      resolved_by_id: admin.id,
      resolved_at: new Date(),
      resolution_note: dto.resolution_note,
    });
  }
}
