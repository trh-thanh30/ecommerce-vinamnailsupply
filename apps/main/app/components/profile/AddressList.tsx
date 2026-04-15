'use client';

import React, { useState } from 'react';
import { Plus, MapPin } from 'lucide-react';
import { AddressCard } from './AddressCard';
import { AddressFormDialog } from './AddressFormDialog';
import { useAddress } from '../../hooks/useAddress';
import { Address } from '../../api/address.api';
import { AddressFormData } from '../../schema/address.schema';
import { useToast } from '@repo/shared';

export function AddressList() {
  const { addresses, isLoading, createAddress, updateAddress, deleteAddress, setDefaultAddress } =
    useAddress();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { success } = useToast();
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const handleCreate = () => {
    setEditingAddress(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (address: Address) => {
    setEditingAddress(address);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (data: AddressFormData) => {
    if (editingAddress) {
      await updateAddress({ id: editingAddress.id, data });
    } else {
      await createAddress(data);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteAddress(id);
    success('Deleted the address successfully!');
  };

  const handleSetDefault = async (id: string) => {
    await setDefaultAddress(id);
    success('Address set as default successfully!');
  };

  if (isLoading && addresses.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-zinc-50 border border-zinc-100 h-64 animate-pulse p-6">
            <div className="h-4 bg-zinc-200 w-24 mb-6" />
            <div className="space-y-4">
              <div className="h-3 bg-zinc-200 w-full" />
              <div className="h-3 bg-zinc-200 w-3/4" />
              <div className="h-3 bg-zinc-200 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Header with Call to Action - matched style */}
      <div className="space-y-10 pb-10 border-b border-zinc-100 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 w-full">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-3">
              <MapPin size={32} className="text-primary-400 shrink-0" />
              <h2 className="text-2xl font-semibold text-primary-400 tracking-tight">
                My Saved Addresses
              </h2>
            </div>
            <p className="text-sm text-zinc-500 font-medium">
              Manage your shipping and billing addresses for a faster checkout experience.
            </p>
          </div>
          <button
            onClick={handleCreate}
            className="bg-white border border-primary-400 hover:bg-primary-50 hover:text-primary-500 cursor-pointer rounded-xs text-primary-400 px-6 py-4 text-sm font-semibold uppercase tracking-widest transition-all flex items-center justify-center gap-2 focus:outline-none"
          >
            <Plus size={14} />
            Add New Address
          </button>
        </div>
      </div>

      {addresses.length === 0 ? (
        <div className="bg-primary-50/40 border border-dashed border-primary-50 py-24 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full bg-white border border-zinc-100 flex items-center justify-center mb-6">
            <MapPin size={24} className="text-primary-400" />
          </div>
          <h3 className="text-sm font-semibold uppercase text-primary-400 mb-2">
            No Addresses Found
          </h3>
          <p className="text-xs text-gray-500 font-medium mb-8">
            You haven&apos;t saved any addresses yet.
          </p>
          <button
            onClick={handleCreate}
            className="border hover:cursor-pointer rounded-xs border-primary-400 text-primary-400 px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-primary-400 hover:text-white transition-all shadow-sm"
          >
            Create Your First Address
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
              isLoading={isLoading}
            />
          ))}
        </div>
      )}

      <AddressFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSubmit={handleSubmit}
        initialData={editingAddress}
        title={editingAddress ? 'Edit Address' : 'Add New Address'}
      />
    </div>
  );
}
