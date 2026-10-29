import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/services/auth-token.service';
import { NotificationModule } from '../notification/notification.module';
import { ReviewReportRepository } from './repositories/review-report.repository';
import { ReviewReportController } from './review-report.controller';
import { ReviewReportService } from './review-report.service';
import { CreateReviewReportUseCase } from './use-cases/create-review-report.use-case';
import { GetReviewReportUseCase } from './use-cases/get-review-report.use-case';
import { ListReviewReportsUseCase } from './use-cases/list-review-reports.use-case';
import { ResolveReviewReportUseCase } from './use-cases/resolve-review-report.use-case';

@Module({
  imports: [NotificationModule],
  controllers: [ReviewReportController],
  providers: [
    ReviewReportService,
    ReviewReportRepository,
    CreateReviewReportUseCase,
    ListReviewReportsUseCase,
    GetReviewReportUseCase,
    ResolveReviewReportUseCase,
    PrismaService,
    AuthTokenService,
  ],
  exports: [ReviewReportService],
})
export class ReviewReportModule {}
