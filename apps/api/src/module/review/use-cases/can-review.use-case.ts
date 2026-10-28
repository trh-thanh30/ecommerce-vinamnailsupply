import { Injectable } from '@nestjs/common';
import { order_status } from '@prisma/client';
import { ForbiddenError, NotFoundError } from 'app/common/response';
import { ReviewRepository } from '../repositories/review.repository';
import { ReviewAssetService } from './review-asset.service';
import { getReviewEligibility } from './review-business-rules';

@Injectable()
export class CanReviewUseCase {
  constructor(
    private readonly reviewRepository: ReviewRepository,
    private readonly reviewAssetService: ReviewAssetService,
  ) {}

  async execute(customerId: string, orderItemId: string) {
    const orderItem = await this.getCustomerOrderItem(customerId, orderItemId);

    if (orderItem.order.status !== order_status.DELIVERED) {
      return { canReview: false, reason: 'ORDER_NOT_DELIVERED' } as const;
    }

    if (!orderItem.product_id) {
      return { canReview: false, reason: 'NOT_PRODUCT_ITEM' } as const;
    }

    const existingReview =
      await this.reviewRepository.findCustomerProductReview(
        customerId,
        orderItem.product_id,
      );

    if (existingReview) {
      if (
        existingReview.order_item_id === orderItem.id ||
        (existingReview.order_item?.order.created_at &&
          orderItem.order.created_at <=
            existingReview.order_item.order.created_at)
      ) {
        return { canReview: false, reason: 'ALREADY_REVIEWED' } as const;
      }

      return {
        canReview: true,
        mode: 'edit',
        review: this.reviewAssetService.enrichReviewImages(existingReview),
      } as const;
    }

    return getReviewEligibility(orderItem);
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
