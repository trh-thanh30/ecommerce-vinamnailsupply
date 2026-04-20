import { SettingsView } from '@/app/views/profile/SettingsView';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Account Settings | Store',
  description: 'Manage your security and notification preferences',
};

export default function SettingsPage() {
  return <SettingsView />;
}
