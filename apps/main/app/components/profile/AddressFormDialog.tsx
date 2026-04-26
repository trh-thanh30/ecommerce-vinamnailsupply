'use client';

import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { useToast } from '@repo/shared';
import { addressSchema, AddressFormData } from '../../schema/address.schema';
import { Address } from '../../api/address.api';
import { CommonAddressForm, AddressFormFieldNames } from '../address/CommonAddressForm';
import { Check } from 'lucide-react';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';

interface AddressFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AddressFormData) => Promise<void>;
  initialData?: Address | null;
  title: string;
}

export function AddressFormDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  title,
}: AddressFormDialogProps) {
  const { success } = useToast();
  const { user } = useAuthStore();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      country: 'GB',
      note: '',
      is_default: false,
    } as AddressFormData,
  });

  useEffect(() => {
    if (open && initialData) {
      reset({
        email: initialData.email || '',
        company: initialData.company || '',
        first_name: initialData.first_name,
        last_name: initialData.last_name,
        receiver_name: initialData.receiver_name || '',
        phone: initialData.phone,
        address_line1: initialData.address_line1,
        address_line2: initialData.address_line2 || '',
        city: initialData.city,
        state: initialData.state || '',
        postal_code: initialData.postal_code,
        country: initialData.country,
        note: initialData.note || '',
        is_default: initialData.is_default,
      });
    } else if (open && !initialData) {
      reset({
        email: user?.email || '',
        company: '',
        first_name: '',
        last_name: '',
        receiver_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'GB',
        note: '',
        is_default: false,
      });
    }
  }, [open, initialData, reset, user?.email]);

  const onFormSubmit = async (data: AddressFormData) => {
    try {
      await onSubmit(data);
      onOpenChange(false);
      reset();
      success('Address saved successfully');
    } catch (error) {
      console.error('Failed to save address:', error);
    }
  };

  const fieldNames: AddressFormFieldNames<AddressFormData> = {
    email: 'email',
    company: 'company',
    first_name: 'first_name',
    last_name: 'last_name',
    phone: 'phone',
    address_line1: 'address_line1',
    address_line2: 'address_line2',
    city: 'city',
    state: 'state',
    postal_code: 'postal_code',
    country: 'country',
    receiver_name: 'receiver_name',
    note: 'note',
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl p-0 border-none bg-transparent shadow-none rounded-none overflow-hidden">
        <div className="bg-white w-full h-full animate-in fade-in zoom-in-[0.98] slide-in-from-bottom-4 duration-500 ease-out">
          <DialogHeader className="p-6 border-b border-zinc-100 flex flex-row items-center justify-between">
            <DialogTitle className="text-base font-semibold uppercase text-primary-400 m-0">
              {title}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onFormSubmit)}
            className="p-6 space-y-6 max-h-[80vh] overflow-y-auto"
          >
            <CommonAddressForm
              register={register}
              errors={errors}
              setValue={setValue}
              fieldNames={fieldNames}
            />

            <div className="pt-2">
              <label className="flex items-center gap-3 cursor-pointer group w-fit">
                <div className="relative w-4 h-4">
                  <input type="checkbox" className="peer sr-only" {...register('is_default')} />
                  <div className="w-4 h-4 border border-zinc-200 rounded-none transition-all bg-white peer-checked:bg-primary-400 peer-checked:border-primary-400" />
                  <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-200 text-white flex items-center justify-center">
                    <Check size={12} strokeWidth={4} />
                  </div>
                </div>
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest group-hover:text-primary-400 transition-colors">
                  Set as default address
                </span>
              </label>
            </div>

            <div className="pt-4 flex gap-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex-1 border border-zinc-200 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 hover:text-primary-400 hover:bg-primary-50 hover:cursor-pointer duration-150 hover:border-primary-400 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-primary-400 hover:cursor-pointer text-white py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-primary-500 transition-all disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : 'Save Address'}
              </button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
