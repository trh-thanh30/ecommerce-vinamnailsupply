import React, { Suspense } from 'react';
import { OrderSuccessView } from '@/app/views';

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <OrderSuccessView />
    </Suspense>
  );
}
