'use client';

import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { BookUser, CheckCircle2, MapPin, Phone, User, X } from 'lucide-react';
import { useAddress } from '@/app/hooks/useAddress';
import { Address } from '@/app/api/address.api';
import { useToast } from '@repo/shared';

interface SelectAddressDialogProps {
  onSelect: (address: Address) => void;
  trigger?: ReactNode;
}

export function SelectAddressDialog({ onSelect, trigger }: SelectAddressDialogProps) {
  const [open, setOpen] = useState(false);
  const { addresses, isLoading } = useAddress({}, { enabled: open });
  const toast = useToast();

  const handleSelect = (address: Address) => {
    onSelect(address);
    toast.success('Address selected from your saved list');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <button
            type="button"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 border border-primary-500 bg-white px-4 py-2.5 text-sm font-medium text-primary-500 transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 sm:w-auto"
          >
            <BookUser size={16} aria-hidden="true" className="shrink-0" />
            Choose a saved address
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden sm:rounded-none border-zinc-100">
        <DialogHeader className="p-4 sm:p-8 border-b border-zinc-50 bg-white sticky top-0 z-10 flex-row items-center justify-between">
          <DialogTitle className="text-lg sm:text-4xl font-medium text-primary-400 uppercase tracking-tight flex items-center gap-2 sm:gap-4 flex-1">
            <div className="p-2 sm:p-3 bg-primary-50 rounded-full shrink-0">
              <MapPin className="text-primary-400 w-4 h-4 sm:w-6 sm:h-6" />
            </div>
            Your Saved Addresses
          </DialogTitle>
          <button
            onClick={() => setOpen(false)}
            className="p-2 -mr-2 transition-all uppercase text-[10px] sm:text-xs font-medium tracking-widest flex items-center gap-2 group/close active:scale-90"
            aria-label="Close saved addresses"
          >
            <span className="hidden sm:inline opacity-0 group-hover/close:opacity-100 transition-opacity text-zinc-400 group-hover/close:text-primary-500">
              Close
            </span>
            <X
              size={20}
              className="text-primary-500 lg:text-gray-900 lg:group-hover/close:text-primary-500 group-hover/close:scale-110 transition-all duration-300 cursor-pointer"
              strokeWidth={3}
            />
          </button>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-8 bg-zinc-50/30">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-6">
              <div className="h-10 w-10 border-2 border-primary-100 border-t-primary-500 rounded-full animate-spin" />
              <p className="text-sm font-medium text-zinc-400 uppercase tracking-[0.2em] animate-pulse text-center">
                Fetching your addresses...
              </p>
            </div>
          ) : addresses.length === 0 ? (
            <div className="text-center py-16 space-y-6">
              <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <MapPin className="text-primary-400" size={40} />
              </div>
              <p className="text-sm font-medium text-primary-400 uppercase tracking-widest">
                No addresses found
              </p>
              <p className="text-xs text-zinc-400 max-w-70 mx-auto leading-relaxed font-medium">
                We couldn&apos;t find any saved addresses in your account. Please enter your details
                manually.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  onClick={() => handleSelect(address)}
                  className="group relative flex h-full cursor-pointer flex-col border border-primary-100 bg-white p-6 ring-1 ring-transparent transition-all duration-500 hover:border-primary-500 hover:shadow-2xl hover:shadow-primary-50 hover:ring-primary-500/20 active:scale-[0.98]"
                >
                  {address.is_default && (
                    <div className="absolute -top-3 left-6 flex items-center gap-2 bg-primary-400 px-3 py-1 text-[9px] font-medium uppercase tracking-widest text-white shadow-lg shadow-primary-50">
                      <CheckCircle2 size={10} strokeWidth={3} />
                      Default
                    </div>
                  )}

                  <div className="mb-4 flex items-center justify-between">
                    <h4 className="text-xs font-medium text-primary-400 uppercase tracking-[0.15em] lg:tracking-widest line-clamp-1">
                      {address.receiver_name || `${address.first_name} ${address.last_name}`}
                    </h4>
                    <div className="w-2 h-2 rounded-full bg-zinc-50 group-hover:bg-primary-500 transition-all duration-500 group-hover:scale-125" />
                  </div>

                  <div className="space-y-4 grow">
                    <div className="flex gap-3">
                      <User size={14} className="text-zinc-300 shrink-0 mt-0.5" />
                      <p className="text-xs font-medium text-gray-900">
                        {address.first_name} {address.last_name}
                      </p>
                    </div>
                    <div className="flex gap-3 text-zinc-500">
                      <MapPin size={14} className="text-zinc-300 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-zinc-900 leading-relaxed uppercase tracking-tight">
                          {address.address_line1}
                        </p>
                        <p className="text-sm font-medium text-zinc-400 leading-relaxed">
                          {address.city}, {address.state} {address.postal_code}
                        </p>
                        <p className="text-[10px] font-medium text-zinc-300 uppercase tracking-widest mt-1">
                          {address.country}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-5 border-t border-zinc-50 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Phone size={12} className="text-zinc-300" />
                      <span className="text-sm font-medium text-zinc-400 tracking-tight">
                        {address.phone}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-medium text-primary-500 uppercase tracking-widest translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500">
                      Select
                      <CheckCircle2 size={12} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
