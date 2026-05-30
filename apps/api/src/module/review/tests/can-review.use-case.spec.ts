jest.mock('../use-cases/review-asset.service', () => ({
  ReviewAssetService: class ReviewAssetService {},
}));

import { order_status } from '@prisma/client';
import { CanReviewUseCase } from '../use-cases/can-review.use-case';

function orderItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'order-item-1',
    product_id: 'product-1',
    review: null,
    order: {
      customer_id: 'customer-1',
      status: order_status.DELIVERED,
      created_at: new Date('2026-01-02T00:00:00.000Z'),
    },
    ...overrides,
  };
}

describe('CanReviewUseCase', () => {
  it('throws when order item is missing or belongs to another customer', async () => {
    await expect(
      new CanReviewUseCase(
        { findReviewableOrderItem: jest.fn().mockResolvedValue(null) } as any,
        {} as any,
      ).execute('customer-1', 'order-item-1'),
    ).rejects.toThrow('Order item not found');

    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest.fn().mockResolvedValue(
            orderItem({
              order: {
                customer_id: 'customer-2',
                status: order_status.DELIVERED,
              },
            }),
          ),
        } as any,
        {} as any,
      ).execute('customer-1', 'order-item-1'),
    ).rejects.toThrow('This order item does not belong to you');
  });

  it('returns not eligible for undelivered or non-product order items', async () => {
    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest.fn().mockResolvedValue(
            orderItem({
              order: {
                customer_id: 'customer-1',
                status: order_status.PENDING,
              },
            }),
          ),
        } as any,
        {} as any,
      ).execute('customer-1', 'order-item-1'),
    ).resolves.toEqual({ canReview: false, reason: 'ORDER_NOT_DELIVERED' });

    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest
            .fn()
            .mockResolvedValue(orderItem({ product_id: null })),
        } as any,
        {} as any,
      ).execute('customer-1', 'order-item-1'),
    ).resolves.toEqual({ canReview: false, reason: 'NOT_PRODUCT_ITEM' });
  });

  it('allows creating or editing based on existing product review recency', async () => {
    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest.fn().mockResolvedValue(orderItem()),
          findCustomerProductReview: jest.fn().mockResolvedValue(null),
        } as any,
        { enrichReviewImages: jest.fn() } as any,
      ).execute('customer-1', 'order-item-1'),
    ).resolves.toEqual({ canReview: true, mode: 'create' });

    const existingReview = {
      id: 'review-1',
      order_item_id: 'older-order-item',
      order_item: {
        order: { created_at: new Date('2026-01-01T00:00:00.000Z') },
      },
    };
    const reviewAssetService = {
      enrichReviewImages: jest
        .fn()
        .mockReturnValue({ id: 'review-1', images: [] }),
    };
    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest.fn().mockResolvedValue(orderItem()),
          findCustomerProductReview: jest
            .fn()
            .mockResolvedValue(existingReview),
        } as any,
        reviewAssetService as any,
      ).execute('customer-1', 'order-item-1'),
    ).resolves.toEqual({
      canReview: true,
      mode: 'edit',
      review: { id: 'review-1', images: [] },
    });

    await expect(
      new CanReviewUseCase(
        {
          findReviewableOrderItem: jest.fn().mockResolvedValue(orderItem()),
          findCustomerProductReview: jest.fn().mockResolvedValue({
            ...existingReview,
            order_item_id: 'order-item-1',
          }),
        } as any,
        reviewAssetService as any,
      ).execute('customer-1', 'order-item-1'),
    ).resolves.toEqual({ canReview: false, reason: 'ALREADY_REVIEWED' });
  });
});
