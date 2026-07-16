import { ProfileShell } from '@/app/components/profile/ProfileShell';
import { buildSeoMetadata } from '@/app/seo';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Account | Vietnam Nail Supply UK',
  description: 'Manage your Vietnam Nail Supply UK account.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return <ProfileShell>{children}</ProfileShell>;
}
