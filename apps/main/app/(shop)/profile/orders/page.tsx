import React from 'react';
import { buildSeoMetadata } from '@/app/seo';
import { ProfileOrderView } from '@/app/views';
import { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'My Orders | Store',
  description: 'Track and manage your boutique purchases',
  robots: {
    index: false,
    follow: false,
  },
});

export default function MyOrdersPage() {
  return <ProfileOrderView />;
}
