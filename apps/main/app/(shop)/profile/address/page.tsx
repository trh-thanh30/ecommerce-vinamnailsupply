import React from 'react';
import { AddressList } from '@/app/components/profile/AddressList';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Addresses | Store',
  description: 'Manage your shipping and billing addresses',
};

export default function ProfileAddressPage() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <AddressList />
    </div>
  );
}
