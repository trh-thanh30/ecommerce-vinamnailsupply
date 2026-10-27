import { Injectable } from '@nestjs/common';
import { User, order_status } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { UpdateReviewDto } from '../dto/update-review.dto';
import { ReviewRepository } from '../repositories/review.repository';
import { isNewerOrderItem } from './review-business-rules';
import { ReviewAssetService } from './review-asset.service';
import { SyncProductReviewStatsUseCase } from './sync-product-review-stats.use-case';

@Injectable()
export class UpdateReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
    private readonly syncProductReviewStatsUseCase: SyncProductReviewStatsUseCase,
  ) {}

  async execute(
    customerId: string,
    user: User,
    reviewId: string,
    dto: UpdateReviewDto,
    files?: {
      images?: Express.Multer.File[];
    },
  ) {
    const review = await this.reviewRepository.findById(reviewId);

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.customer_id !== customerId) {
      throw new ForbiddenError('Not your review');
    }

    const updateOrderItem = dto.order_item_id
      ? await this.getCustomerOrderItem(customerId, dto.order_item_id)
      : undefined;

    if (updateOrderItem) {
      if (updateOrderItem.order.status !== order_status.DELIVERED) {
        throw new BadRequestError('Cannot review: ORDER_NOT_DELIVERED');
      }

      if (!updateOrderItem.product_id) {
        throw new BadRequestError('Only product order items can be reviewed');
      }

      if (updateOrderItem.product_id !== review.product_id) {
        throw new BadRequestError(
          'Review product does not match the order item',
        );
      }

      if (review.order_item_id === updateOrderItem.id) {
        throw new BadRequestError('Cannot review: ALREADY_REVIEWED');
      }

      const currentReviewOrderItem = review.order_item_id
        ? await this.reviewRepository.findOrderItemOrderDate(
            review.order_item_id,
          )
        : null;

      if (
        !isNewerOrderItem(
          updateOrderItem.order.created_at,
          currentReviewOrderItem?.order.created_at,
        )
      ) {
        throw new BadRequestError('Cannot review: ALREADY_REVIEWED');
      }
    }

    const shouldUpdateImages =
      dto.images !== undefined || Boolean(files?.images?.length);
    const assets = shouldUpdateImages
      ? await this.reviewAssetService.resolveReviewAssets(
          user,
          review.product_id,
          dto.images,
          files?.images,
        )
      : undefined;
    const imageAssetIds = assets?.map((asset) => asset.id);
    const imageUrls = assets?.map((asset) => asset.url);

    return await this.reviewRepository.transaction(async (tx) => {
      const updatedReview = await this.reviewRepository.update(
        reviewId,
        {
          rating: dto.rating,
          title: dto.title,
          content: dto.content,
          edited_at: new Date(),
          order_item: updateOrderItem
            ? { connect: { id: updateOrderItem.id } }
            : undefined,
          ...(shouldUpdateImages && {
            images: imageUrls || [],
            review_images: {
              deleteMany: {},
              create: (imageAssetIds || []).map((assetId) => ({
                asset: { connect: { id: assetId } },
              })),
            },
          }),
        },
        tx,
      );

      if (
        review.is_approved &&
        dto.rating !== undefined &&
        dto.rating !== review.rating
      ) {
        await this.syncProductReviewStatsUseCase.execute(review.product_id, tx);
      }

      return updatedReview;
    });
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
