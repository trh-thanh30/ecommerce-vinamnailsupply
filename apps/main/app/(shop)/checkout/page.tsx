import { buildSeoMetadata } from '@/app/seo';
import { CheckOutView } from '@/app/views';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Checkout | Vietnam Nail Supply UK',
  description: 'Complete your order for professional nail supplies in the UK.',
  alternates: {
    canonical: '/checkout',
  },
  robots: {
    index: false,
    follow: false,
  },
});

export default function CheckoutPage() {
  return <CheckOutView />;
}
