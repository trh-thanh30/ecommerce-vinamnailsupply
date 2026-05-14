'use client';

import ReviewForm from '@/app/components/reviews/ReviewForm';
import { OrderItem, type CanReviewResponse, type Review } from '@repo/shared';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { useState } from 'react';
import { OrderDetailView } from './components/OrderDetailView';

interface OrderDetailPageViewProps {
  orderId: string;
}

interface ReviewingItem {
  productId: string;
  orderItemId: string;
  productName: string;
  existingReview?: Review;
}

export function OrderDetailPageView({ orderId }: OrderDetailPageViewProps) {
  const [reviewingItem, setReviewingItem] = useState<ReviewingItem | null>(null);

  const handleReview = (item: OrderItem, eligibility?: CanReviewResponse) => {
    if (!item.product_id) return;

    setReviewingItem({
      productId: item.product_id,
      orderItemId: item.id,
      productName: item.name,
      existingReview: eligibility?.review,
    });
  };

  return (
    <>
      <OrderDetailView orderId={orderId} onReview={handleReview} />

      <Dialog open={!!reviewingItem} onOpenChange={(open) => !open && setReviewingItem(null)}>
        <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-x-hidden overflow-y-auto rounded-none border-none p-0 sm:h-auto sm:max-h-[90dvh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:rounded-3xl">
          <DialogHeader className="hidden">
            <DialogTitle>Review {reviewingItem?.productName}</DialogTitle>
          </DialogHeader>
          {reviewingItem && (
            <ReviewForm
              productId={reviewingItem.productId}
              orderItemId={reviewingItem.orderItemId}
              existingReview={reviewingItem.existingReview}
              onCancel={() => setReviewingItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
