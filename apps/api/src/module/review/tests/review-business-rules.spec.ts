import { order_status } from '@prisma/client';
import {
  getReviewEligibility,
  isNewerOrderItem,
} from '../use-cases/review-business-rules';

describe('review business rules', () => {
  it('allows reviews only for delivered order items without existing review', () => {
    expect(
      getReviewEligibility({
        review: null,
        order: { status: order_status.PENDING },
      }),
    ).toEqual({ canReview: false, reason: 'ORDER_NOT_DELIVERED' });

    expect(
      getReviewEligibility({
        review: { id: 'review-1' },
        order: { status: order_status.DELIVERED },
      }),
    ).toEqual({ canReview: false, reason: 'ALREADY_REVIEWED' });

    expect(
      getReviewEligibility({
        review: null,
        order: { status: order_status.DELIVERED },
      }),
    ).toEqual({ canReview: true, mode: 'create' });
  });

  it('compares order item recency', () => {
    expect(isNewerOrderItem(new Date('2026-01-02'), null)).toBe(true);
    expect(
      isNewerOrderItem(new Date('2026-01-02'), new Date('2026-01-01')),
    ).toBe(true);
    expect(
      isNewerOrderItem(new Date('2026-01-01'), new Date('2026-01-02')),
    ).toBe(false);
  });
});
