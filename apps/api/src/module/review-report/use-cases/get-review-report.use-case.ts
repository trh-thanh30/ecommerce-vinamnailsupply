import { Injectable } from '@nestjs/common';
import { NotFoundError } from 'app/common/response';
import { ReviewReportRepository } from '../repositories/review-report.repository';

@Injectable()
export class GetReviewReportUseCase {
  constructor(
    private readonly reviewReportRepository: ReviewReportRepository,
  ) {}

  async execute(reportId: string) {
    const report = await this.reviewReportRepository.findById(reportId);

    if (!report) {
      throw new NotFoundError('Review report not found');
    }

    return report;
  }
}
