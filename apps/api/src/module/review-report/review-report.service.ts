import { Injectable } from '@nestjs/common';
import { User, review_report_status } from '@prisma/client';
import { CreateReviewReportDto } from './dto/create-review-report.dto';
import { ListReviewReportsDto } from './dto/list-review-reports.dto';
import { ResolveReviewReportDto } from './dto/resolve-review-report.dto';
import { CreateReviewReportUseCase } from './use-cases/create-review-report.use-case';
import { GetReviewReportUseCase } from './use-cases/get-review-report.use-case';
import { ListReviewReportsUseCase } from './use-cases/list-review-reports.use-case';
import { ResolveReviewReportUseCase } from './use-cases/resolve-review-report.use-case';

@Injectable()
export class ReviewReportService {
  constructor(
    private readonly createReviewReportUseCase: CreateReviewReportUseCase,
    private readonly listReviewReportsUseCase: ListReviewReportsUseCase,
    private readonly getReviewReportUseCase: GetReviewReportUseCase,
    private readonly resolveReviewReportUseCase: ResolveReviewReportUseCase,
  ) {}

  create(reviewId: string, reporter: User, dto: CreateReviewReportDto) {
    return this.createReviewReportUseCase.execute(reviewId, reporter, dto);
  }

  findAllAdmin(query: ListReviewReportsDto) {
    return this.listReviewReportsUseCase.execute(query);
  }

  findOneAdmin(reportId: string) {
    return this.getReviewReportUseCase.execute(reportId);
  }

  resolve(
    reportId: string,
    admin: Pick<User, 'id'>,
    dto: ResolveReviewReportDto,
  ) {
    return this.resolveReviewReportUseCase.execute(
      reportId,
      admin,
      review_report_status.RESOLVED,
      dto,
    );
  }

  reject(
    reportId: string,
    admin: Pick<User, 'id'>,
    dto: ResolveReviewReportDto,
  ) {
    return this.resolveReviewReportUseCase.execute(
      reportId,
      admin,
      review_report_status.REJECTED,
      dto,
    );
  }
}
