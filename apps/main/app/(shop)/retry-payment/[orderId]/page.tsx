import RetryPaymentView from '@/app/views/retry-payment/RetryPaymentView';
import { Metadata } from 'next';
import { Suspense } from 'react';
export const metadata: Metadata = {
  title: 'Retry Payment',
  description: 'Retry Payment',
};

export default function RetryPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="h-8 w-8 border-4 border-zinc-200 border-t-primary-400 rounded-full animate-spin" />
        </div>
      }
    >
      <RetryPaymentView />
    </Suspense>
  );
}
