import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/services/auth-token.service';
import { NotificationModule } from '../notification/notification.module';
import { AssetsModule } from '../assets/assets.module';
import { ReviewRepository } from './repositories/review.repository';
import { ReviewController } from './review.controller';
import { ReviewService } from './review.service';
import { ApproveReviewUseCase } from './use-cases/approve-review.use-case';
import { CanReviewUseCase } from './use-cases/can-review.use-case';
import { CreateReviewUseCase } from './use-cases/create-review.use-case';
import { GetAdminReviewUseCase } from './use-cases/get-admin-review.use-case';
import { GetReviewStatsUseCase } from './use-cases/get-review-stats.use-case';
import { ListAdminReviewsUseCase } from './use-cases/list-admin-reviews.use-case';
import { ListProductReviewsUseCase } from './use-cases/list-product-reviews.use-case';
import { RemoveReviewFromStorefrontUseCase } from './use-cases/remove-review-from-storefront.use-case';
import { RemoveReviewUseCase } from './use-cases/remove-review.use-case';
import { ReviewAssetService } from './use-cases/review-asset.service';
import { SyncProductReviewStatsUseCase } from './use-cases/sync-product-review-stats.use-case';
import { UpdateReviewUseCase } from './use-cases/update-review.use-case';

@Module({
  imports: [AssetsModule, NotificationModule],
  controllers: [ReviewController],
  providers: [
    ReviewService,
    ReviewRepository,
    ReviewAssetService,
    CanReviewUseCase,
    CreateReviewUseCase,
    UpdateReviewUseCase,
    ApproveReviewUseCase,
    ListAdminReviewsUseCase,
    GetAdminReviewUseCase,
    ListProductReviewsUseCase,
    GetReviewStatsUseCase,
    RemoveReviewUseCase,
    RemoveReviewFromStorefrontUseCase,
    SyncProductReviewStatsUseCase,
    PrismaService,
    AuthTokenService,
  ],
  exports: [ReviewService],
})
export class ReviewModule {}
