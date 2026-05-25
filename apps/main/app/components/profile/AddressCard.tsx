'use client';

import React from 'react';
import { MapPin, Phone, User, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Address } from '../../api/address.api';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';

interface AddressCardProps {
  address: Address;
  onEdit: (address: Address) => void;
  onDelete: (id: string) => void;
  onSetDefault: (id: string) => void;
  isLoading?: boolean;
}

export function AddressCard({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  isLoading,
}: AddressCardProps) {
  return (
    <div
      className={cn(
        'group relative bg-white border p-6 transition-all duration-300 h-full flex flex-col',
        address.is_default
          ? 'border-primary-400 shadow-sm'
          : 'border-zinc-100 hover:border-zinc-300',
      )}
    >
      {/* Default Badge */}
      {address.is_default && (
        <div className="absolute -top-3 left-4 bg-primary-400 text-white px-3 py-1 text-xs font-semibold uppercase tracking-widest flex items-center gap-1.5">
          <CheckCircle2 size={10} strokeWidth={3} />
          Default
        </div>
      )}

      {/* Header / Receiver Name */}
      <div className="mb-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-primary-400 line-clamp-1">
            {address.receiver_name || `${address.first_name} ${address.last_name}`}
          </h3>
          <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(address)}
              disabled={isLoading}
              className="p-2 text-zinc-400 cursor-pointer hover:text-primary-500 hover:bg-zinc-50 transition-all rounded-full"
              aria-label="Edit address"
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
                  disabled={isLoading}
                  className="p-2 text-zinc-400 cursor-pointer hover:text-primary-500 hover:bg-zinc-50 transition-all rounded-full"
                  aria-label="Delete address"
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              }
            />
          </div>
        </div>
        <div className="h-px w-8 bg-zinc-200 mt-2" />
      </div>

      {/* Content */}
      <div className="space-y-4 grow">
        <div className="flex gap-3">
          <User size={14} className="text-zinc-400 shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-gray-900">
            {address.first_name} {address.last_name}
          </p>
        </div>

        <div className="flex gap-3">
          <Phone size={14} className="text-zinc-400 shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-gray-900">{address.phone}</p>
        </div>

        <div className="flex gap-3">
          <MapPin size={14} className="text-zinc-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-gray-900 leading-relaxed">
              {address.address_line1}
              {address.address_line2 && <span className="block">{address.address_line2}</span>}
            </p>
            <p className="text-sm font-medium text-zinc-500">
              {address.city}, {address.state && `${address.state}, `}
              {address.postal_code}
            </p>
            <p className="text-sm font-semibold text-zinc-400 uppercase tracking-tight">
              {address.country}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Actions */}
      {!address.is_default && (
        <div className="mt-6 pt-4 border-t border-zinc-50">
          <button
            onClick={() => onSetDefault(address.id)}
            disabled={isLoading}
            className="w-full text-xs font-semibold uppercase tracking-widest text-zinc-400 hover:text-primary-400 transition-colors py-2 text-left flex items-center gap-2 group/btn"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-zinc-200 group-hover/btn:bg-gray-900 transition-colors" />
            Set as Default
          </button>
        </div>
      )}
    </div>
  );
}
