import React, { Suspense } from 'react';
import { OrderSuccessView } from '@/app/views';
import { buildSeoMetadata } from '@/app/seo';
import { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Order Successful | Moonshie Gel & Polish',
  description: 'Your order has been placed successfully. Thank you for shopping with us!',
  robots: {
    index: false,
    follow: false,
  },
});

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <OrderSuccessView />
    </Suspense>
  );
}
