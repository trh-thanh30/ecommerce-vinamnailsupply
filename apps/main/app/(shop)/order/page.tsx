import { buildSeoMetadata } from '@/app/seo';
import React, { Suspense } from 'react';
import { OrderSuccessView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Order Status | Vietnam Nail Supply UK',
  description: 'View your nail supply order status and confirmation details.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <OrderSuccessView />
    </Suspense>
  );
}
