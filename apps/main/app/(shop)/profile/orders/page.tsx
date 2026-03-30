import React from 'react';
import { ProfileOrderView } from '@/app/views';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Orders | Store',
  description: 'Track and manage your boutique purchases',
};

export default function MyOrdersPage() {
  return <ProfileOrderView />;
}
