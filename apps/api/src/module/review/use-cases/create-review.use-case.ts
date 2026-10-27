import { Injectable } from '@nestjs/common';
import { Prisma, User, order_status } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { CreateReviewDto } from '../dto/create-review.dto';
import { ReviewRepository } from '../repositories/review.repository';
import { getReviewEligibility } from './review-business-rules';
import { ReviewAssetService } from './review-asset.service';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class CreateReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
  ) {}

  async execute(
    customerId: string,
    user: User,
    dto: CreateReviewDto,
    files?: {
      images?: Express.Multer.File[];
    },
  ) {
    const orderItem = await this.getCustomerOrderItem(
      customerId,
      dto.order_item_id,
    );

    if (orderItem.order.status !== order_status.DELIVERED) {
      throw new BadRequestError('Cannot review: ORDER_NOT_DELIVERED');
    }

    const eligibility = getReviewEligibility(orderItem);

    if (!eligibility.canReview) {
      throw new BadRequestError(`Cannot review: ${eligibility.reason}`);
    }

    if (!orderItem.product_id) {
      throw new BadRequestError('Only product order items can be reviewed');
    }

    if (orderItem.product_id !== dto.product_id) {
      throw new BadRequestError('Review product does not match the order item');
    }

    const existingReview =
      await this.reviewRepository.findCustomerProductReview(
        customerId,
        dto.product_id,
      );

    if (existingReview) {
      throw new BadRequestError('Cannot review: ALREADY_REVIEWED');
    }

    const assets = await this.reviewAssetService.resolveReviewAssets(
      user,
      dto.product_id,
      dto.images,
      files?.images,
    );
    const imageIds = assets.map((asset) => asset.id);
    const imageUrls = assets.map((asset) => asset.url);

    try {
      return await this.reviewRepository.transaction(async (tx) => {
        const review = await this.reviewRepository.create(
          {
            customer: { connect: { id: customerId } },
            product: { connect: { id: dto.product_id } },
            order_item: { connect: { id: dto.order_item_id } },
            rating: dto.rating,
            title: dto.title,
            content: dto.content,
            images: imageUrls,
            is_verified: true,
            is_approved: true,
            review_images: {
              create: imageIds.map((assetId) => ({
                asset: { connect: { id: assetId } },
              })),
            },
          },
          tx,
        );

        await this.syncProductReviewStatsUseCase.execute(dto.product_id, tx);

        return review;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestError('Cannot review: ALREADY_REVIEWED');
      }

      throw error;
    }
  }

  private async getCustomerOrderItem(customerId: string, orderItemId: string) {
    const orderItem = await this.reviewRepository.findReviewableOrderItem(
      customerId,
      orderItemId,
    );

    if (!orderItem) {
      throw new NotFoundError('Order item not found');
    }

    if (orderItem.order.customer_id !== customerId) {
      throw new ForbiddenError('This order item does not belong to you');
    }

    return orderItem;
  }
}
