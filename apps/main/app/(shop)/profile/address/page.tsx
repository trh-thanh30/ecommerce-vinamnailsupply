import React from 'react';
import { AddressList } from '@/app/components/profile/AddressList';
import { buildSeoMetadata } from '@/app/seo';
import { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'My Addresses | Store',
  description: 'Manage your shipping and billing addresses',
  robots: {
    index: false,
    follow: false,
  },
});

export default function ProfileAddressPage() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <AddressList />
    </div>
  );
}
