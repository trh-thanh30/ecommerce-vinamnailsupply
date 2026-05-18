import { buildSeoMetadata } from '@/app/seo';
import WishListView from '@/app/views/wishlist/WishListView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Wishlist | Vietnam Nail Supply UK',
  description: 'Save professional nail supplies and salon products to your wishlist.',
  alternates: {
    canonical: '/wishlist',
  },
  robots: {
    index: false,
    follow: false,
  },
});

export default function WishlistPage() {
  return <WishListView />;
}
