import { Injectable } from '@nestjs/common';
import { ListReviewReportsDto } from '../dto/list-review-reports.dto';
import { ReviewReportRepository } from '../repositories/review-report.repository';

@Injectable()
export class ListReviewReportsUseCase {
  constructor(
    private readonly reviewReportRepository: ReviewReportRepository,
  ) {}

  async execute(query: ListReviewReportsDto) {
    const safePage = Math.max(1, query.page);
    const safeLimit = Math.max(1, query.limit);
    const skip = (safePage - 1) * safeLimit;
    const [items, total] = await this.reviewReportRepository.list({
      skip,
      take: safeLimit,
      filters: {
        q: query.q,
        status: query.status,
        reason: query.reason,
        review_id: query.review_id,
        product_id: query.product_id,
        reporter_user_id: query.reporter_user_id,
        sort_by: query.sort_by,
        sort: query.sort,
      },
    });

    return {
      items,
      meta: {
        total,
        page: safePage,
        limit: safeLimit,
        last_page: Math.ceil(total / safeLimit),
      },
    };
  }
}
