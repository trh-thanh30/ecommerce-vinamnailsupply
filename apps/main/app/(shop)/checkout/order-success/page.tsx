import React, { Suspense } from 'react';
import { OrderSuccessView } from '@/app/views';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Order Successful | Hollywood Nails Supply',
  description: 'Your order has been placed successfully. Thank you for shopping with us!',
};

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <OrderSuccessView />
    </Suspense>
  );
}
