import { buildSeoMetadata } from '@/app/seo';
import { ProfileView } from '@/app/views/profile/ProfileView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'My Profile | Vietnam Nail Supply UK',
  description: 'Manage your Vietnam Nail Supply UK customer profile.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function ProfilePage() {
  return <ProfileView />;
}
