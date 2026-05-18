import { buildSeoMetadata } from '@/app/seo';
import { CartView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Shopping Cart | Vietnam Nail Supply UK',
  description: 'Review your nail supply basket before checkout.',
  alternates: {
    canonical: '/cart',
  },
  robots: {
    index: false,
    follow: false,
  },
});

export default function CartPage() {
  return <CartView />;
}
