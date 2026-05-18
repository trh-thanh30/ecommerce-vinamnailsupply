import { buildSeoMetadata } from '@/app/seo';
import NotificationsView from '@/app/views/profile/NotificationsView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Notifications | Vietnam Nail Supply UK',
  description: 'View account and order notifications from Vietnam Nail Supply UK.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function NotificationsPage() {
  return <NotificationsView />;
}
