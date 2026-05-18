import { buildSeoMetadata } from '@/app/seo';
import WishListView from '@/app/views/wishlist/WishListView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'My Wishlist | Vietnam Nail Supply UK',
  description: 'View saved nail supplies and salon products in your account.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function ProfileWishlistPage() {
  return <WishListView isProfileView />;
}
