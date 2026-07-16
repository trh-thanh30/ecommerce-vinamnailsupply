import { buildSeoMetadata } from '@/app/seo';
import RetryPaymentView from '@/app/views/retry-payment/RetryPaymentView';
import { Metadata } from 'next';
import { Suspense } from 'react';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Retry Payment | Vietnam Nail Supply UK',
  description: 'Retry payment for your Vietnam Nail Supply UK order.',
  robots: {
    index: false,
    follow: false,
  },
});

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
