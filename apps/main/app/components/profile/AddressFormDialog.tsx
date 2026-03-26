'use client';

import React, { useEffect } from 'react';
import { useForm, UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { addressSchema, AddressFormData } from '../../schema/address.schema';
import { Address } from '../../api/address.api';

interface AddressFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AddressFormData) => Promise<void>;
  initialData?: Address | null;
  title: string;
}

const InputField = ({
  label,
  required,
  type = 'text',
  placeholder,
  name,
  register,
  error,
}: {
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  name: keyof AddressFormData;
  register: UseFormRegister<AddressFormData>;
  error?: string;
}) => (
  <div className="space-y-1.5">
    <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1">
      {label}
      {required && <span className="text-primary-400 font-bold">*</span>}
    </label>
    <input
      type={type}
      {...register(name)}
      placeholder={placeholder}
      className={cn(
        'w-full bg-white border p-2.5 rounded-none focus:outline-none transition-all text-sm font-medium placeholder:text-zinc-300',
        error
          ? 'border-primary-400 focus:border-primary-400 focus:ring-1 focus:ring-primary-400/20'
          : 'border-zinc-200 focus:border-gray-900 focus:ring-1 focus:ring-gray-900/10',
      )}
    />
    {error && (
      <p className="text-[10px] text-primary-400 font-bold uppercase tracking-tight mt-1">
        {error}
      </p>
    )}
  </div>
);

export function AddressFormDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  title,
}: AddressFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(addressSchema) as any,
    defaultValues: {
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
    } as AddressFormData,
  });

  useEffect(() => {
    if (open && initialData) {
      reset({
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
  }, [open, initialData, reset]);

  const onFormSubmit = async (data: AddressFormData) => {
    try {
      await onSubmit(data);
      onOpenChange(false);
      reset();
    } catch (error) {
      console.error('Failed to save address:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-0 border-none bg-white rounded-none overflow-hidden">
        <DialogHeader className="p-6 border-b border-zinc-100 flex flex-row items-center justify-between">
          <DialogTitle className="text-xs font-bold uppercase tracking-[0.2em] text-gray-900 m-0">
            {title}
          </DialogTitle>
          <button
            onClick={() => onOpenChange(false)}
            className="text-zinc-400 hover:text-gray-900 transition-colors"
          >
            <X size={18} />
          </button>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onFormSubmit)}
          className="p-6 space-y-6 max-h-[80vh] overflow-y-auto"
        >
          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="First Name"
              required
              name="first_name"
              register={register}
              error={errors.first_name?.message}
            />
            <InputField
              label="Last Name"
              required
              name="last_name"
              register={register}
              error={errors.last_name?.message}
            />
          </div>

          <InputField
            label="Receiver Name (Optional)"
            name="receiver_name"
            register={register}
            error={errors.receiver_name?.message}
            placeholder="e.g. Home, Office"
          />

          <InputField
            label="Phone"
            required
            type="tel"
            name="phone"
            register={register}
            error={errors.phone?.message}
          />

          <div className="space-y-4 pt-2">
            <InputField
              label="Street Address"
              required
              name="address_line1"
              register={register}
              error={errors.address_line1?.message}
              placeholder="House number and street name"
            />
            <InputField
              label="Apartment, suite, etc. (Optional)"
              name="address_line2"
              register={register}
              error={errors.address_line2?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="Town / City"
              required
              name="city"
              register={register}
              error={errors.city?.message}
            />
            <InputField
              label="County / State (Optional)"
              name="state"
              register={register}
              error={errors.state?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="Postcode"
              required
              name="postal_code"
              register={register}
              error={errors.postal_code?.message}
            />
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                Country <span className="text-primary-400 font-bold">*</span>
              </label>
              <select
                {...register('country')}
                className="w-full bg-white border border-zinc-200 p-2.5 rounded-none focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900/10 transition-all text-sm font-medium appearance-none"
              >
                <option value="GB">United Kingdom (UK)</option>
                <option value="US">United States (US)</option>
                <option value="VN">Vietnam</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
              Note (Optional)
            </label>
            <textarea
              {...register('note')}
              rows={3}
              className="w-full bg-white border border-zinc-200 p-2.5 rounded-none focus:outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900/10 transition-all text-sm font-medium placeholder:text-zinc-300 resize-none"
              placeholder="Notes about your delivery"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer group w-fit">
              <div className="relative w-4 h-4">
                <input type="checkbox" className="peer sr-only" {...register('is_default')} />
                <div className="w-4 h-4 border border-zinc-200 rounded-none transition-all bg-white peer-checked:bg-gray-900 peer-checked:border-gray-900" />
                <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-200 text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={4} />
                </div>
              </div>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest group-hover:text-gray-900 transition-colors">
                Set as default address
              </span>
            </label>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 border border-zinc-200 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500 hover:text-gray-900 hover:border-gray-900 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-gray-900 text-white py-4 text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-primary-500 transition-all disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
