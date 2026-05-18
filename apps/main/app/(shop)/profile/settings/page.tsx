import { buildSeoMetadata } from '@/app/seo';
import { SettingsView } from '@/app/views/profile/SettingsView';
import { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Account Settings | Store',
  description: 'Manage your security and notification preferences',
  robots: {
    index: false,
    follow: false,
  },
});

export default function SettingsPage() {
  return <SettingsView />;
}
