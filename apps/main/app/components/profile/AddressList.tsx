'use client';

import { cn } from '@/lib/utils';
import { useToast } from '@repo/shared';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@repo/ui/table';
import {
  Edit2,
  LayoutGrid,
  Loader2,
  MapPin,
  Plus,
  Search,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Address } from '../../api/address.api';
import { useAddress } from '../../hooks/useAddress';
import { AddressFormData } from '../../schema/address.schema';
import { AddressCard } from './AddressCard';
import { AddressFormDialog } from './AddressFormDialog';

export function AddressList() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewType, setViewType] = useState<'card' | 'table'>('card');
  const [page, setPage] = useState(1);
  const limit = 9;
  const {
    addresses,
    pagination,
    isInitialLoading,
    isFetching,
    isMutating,
    isLoading,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
  } = useAddress({
    q: debouncedSearch || undefined,
    page,
    limit,
    sort_by: 'created_at',
    sort: 'desc',
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { success } = useToast();
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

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

  const isSearchPending = search.trim() !== debouncedSearch || isFetching;
  const actionLoading = isMutating;

  if (isInitialLoading) {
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
        <div className="flex w-full flex-col justify-between gap-6 lg:flex-row lg:items-end">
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
            className="flex items-center justify-center gap-2 rounded-xs border border-primary-400 bg-white px-6 py-4 text-sm font-semibold tracking-widest text-primary-400 uppercase transition-all hover:cursor-pointer hover:bg-primary-50 hover:text-primary-500 focus:outline-none"
          >
            <Plus size={14} />
            Add New Address
          </button>
        </div>
        <div className="flex w-full justify-between flex-col gap-3 animate-in fade-in duration-500 sm:flex-row lg:w-auto">
          <div className="relative flex-1 lg:flex-none">
            {isSearchPending ? (
              <Loader2
                className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-primary-400"
                size={18}
              />
            ) : (
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                size={18}
              />
            )}
            <input
              type="text"
              placeholder="Search addresses..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-md border border-zinc-50 bg-white py-3 pr-4 pl-10 text-sm shadow-sm transition-all focus:border-primary-400 focus:ring-2 focus:ring-primary-400/20 focus:outline-none lg:w-md"
            />
          </div>

          <div className="hidden items-center rounded-sm bg-gray-50 p-2 sm:flex">
            <button
              type="button"
              onClick={() => setViewType('card')}
              className={cn(
                'rounded-lg p-1.5 transition-all',
                viewType === 'card'
                  ? 'bg-white text-primary-400 shadow-sm'
                  : 'text-zinc-400 hover:cursor-pointer hover:text-primary-400',
              )}
              aria-label="View as cards"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              onClick={() => setViewType('table')}
              className={cn(
                'rounded-lg p-1.5 transition-all',
                viewType === 'table'
                  ? 'bg-white text-primary-400 shadow-sm'
                  : 'text-zinc-400 hover:cursor-pointer hover:text-primary-400',
              )}
              aria-label="View as table"
            >
              <TableIcon size={18} />
            </button>
          </div>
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
      ) : viewType === 'table' ? (
        <AddressTable
          addresses={addresses}
          isLoading={actionLoading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onSetDefault={handleSetDefault}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSetDefault={handleSetDefault}
              isLoading={actionLoading}
            />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-100 pt-6">
          <p className="text-xs font-medium text-zinc-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrev || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-md border border-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-500 transition-all hover:border-primary-400 hover:text-primary-400 disabled:pointer-events-none disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNext || isLoading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-md border border-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-500 transition-all hover:border-primary-400 hover:text-primary-400 disabled:pointer-events-none disabled:opacity-50"
            >
              Next
            </button>
          </div>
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

function AddressTable({
  addresses,
  isLoading,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  addresses: Address[];
  isLoading: boolean;
  onEdit: (address: Address) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-zinc-100 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Receiver</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Address</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {addresses.map((address) => (
            <TableRow key={address.id}>
              <TableCell className="font-medium">
                {address.receiver_name || `${address.first_name} ${address.last_name}`}
              </TableCell>
              <TableCell>
                <div className="space-y-1 text-sm">
                  {address.email && <p>{address.email}</p>}
                  <p className="text-zinc-500">{address.phone}</p>
                </div>
              </TableCell>
              <TableCell>
                <div className="max-w-md space-y-1 text-sm">
                  <p className="font-medium text-zinc-900">
                    {address.address_line1}
                    {address.address_line2 && `, ${address.address_line2}`}
                  </p>
                  <p className="text-zinc-500">
                    {address.city}
                    {address.state && `, ${address.state}`}, {address.postal_code},{' '}
                    {address.country}
                  </p>
                </div>
              </TableCell>
              <TableCell>
                {address.is_default ? (
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-[10px] font-semibold tracking-widest text-primary-400 uppercase">
                    Default
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSetDefault(address.id)}
                    className="text-xs font-semibold text-zinc-400 transition-colors hover:text-primary-400 disabled:pointer-events-none disabled:opacity-60"
                  >
                    Set default
                  </button>
                )}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(address)}
                    disabled={isLoading}
                    className="rounded-full p-2 text-zinc-400 transition-all hover:bg-zinc-50 hover:text-primary-500 disabled:pointer-events-none disabled:opacity-60"
                    title="Edit"
                  >
                    <Edit2 size={16} />
                  </button>
                  <ConfirmDialog
                    title="Delete Address"
                    description="Are you sure you want to delete this address?"
                    onConfirm={() => onDelete(address.id)}
                    trigger={
                      <button
                        type="button"
                        disabled={isLoading}
                        className="rounded-full p-2 text-zinc-400 transition-all hover:bg-zinc-50 hover:text-primary-500 disabled:pointer-events-none disabled:opacity-60"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    }
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
