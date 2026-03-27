'use client';

import React, { useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { ChevronDown, MapPin, Check } from 'lucide-react';
import { UseFormRegister, FieldErrors, UseFormSetValue } from 'react-hook-form';
import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { SelectAddressDialog } from './SelectAddressDialog';
import { Address } from '@/app/api/address.api';

interface BillingFormProps {
  className?: string;
  register: UseFormRegister<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
  setValue: UseFormSetValue<CheckoutFormData>;
  shipToDifferent: boolean;
  setShipToDifferent: (val: boolean) => void;
  createAccount: boolean;
  setCreateAccount: (val: boolean) => void;
}

const InputField = ({
  label,
  required,
  type = 'text',
  placeholder,
  containerClassName,
  name,
  register,
  error,
}: {
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  containerClassName?: string;
  name: keyof CheckoutFormData;
  register: UseFormRegister<CheckoutFormData>;
  error?: string;
}) => (
  <div className={cn('space-y-2', containerClassName)}>
    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1">
      {label}
      {required && <span className="text-primary-400 font-bold">*</span>}
    </label>
    <input
      type={type}
      {...register(name)}
      placeholder={placeholder}
      className={cn(
        'w-full bg-white border p-4 rounded-none focus:outline-none transition-all text-sm font-bold placeholder:text-zinc-200 group-hover:border-zinc-300',
        error
          ? 'border-primary-400 focus:border-primary-400 focus:ring-1 focus:ring-primary-400/10'
          : 'border-zinc-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/10',
      )}
    />
    {error && (
      <p className="text-xs text-primary-400 font-bold uppercase tracking-tight mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
        {error}
      </p>
    )}
  </div>
);

export default function BillingForm({
  className,
  register,
  errors,
  setValue,
  shipToDifferent,
  setShipToDifferent,
  createAccount,
  setCreateAccount,
}: BillingFormProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const shippingRef = useRef<HTMLDivElement>(null);
  const createAccountRef = useRef<HTMLDivElement>(null);
  const shippingToggleRef = useRef<HTMLDivElement>(null);

  // Tự động mở form nếu có bất kỳ lỗi nào bên trong phần Billing
  useEffect(() => {
    const hasBillingErrors = Object.keys(errors).some(
      (key) =>
        key.startsWith('billing_') || key === 'account_password' || key.startsWith('shipping_'),
    );

    if (hasBillingErrors && !isOpen) {
      setIsOpen(true);
    }
  }, [errors, isOpen]);

  const toggleOpen = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);

    if (!nextState) return;

    setTimeout(() => {
      if (containerRef.current) {
        const headerHeight =
          document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
        const elementPosition = containerRef.current.getBoundingClientRect().top + window.scrollY;
        // Thêm khoảng cách đệm 20px thay vì dùng scroll-mt cố định
        const offsetPosition = elementPosition - headerHeight - 20;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    }, 350);
  };

  const handleCreateAccountToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setCreateAccount(isChecked);

    setTimeout(
      () => {
        if (createAccountRef.current) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition =
            createAccountRef.current.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 20;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      },
      isChecked ? 100 : 300,
    );
  };

  const handleShippingToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setShipToDifferent(isChecked);

    setTimeout(
      () => {
        if (shippingToggleRef.current) {
          const headerHeight =
            document.querySelector('.sticky.top-0')?.getBoundingClientRect().height || 0;
          const elementPosition =
            shippingToggleRef.current.getBoundingClientRect().top + window.scrollY;
          const offsetPosition = elementPosition - headerHeight - 20;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }
      },
      isChecked ? 100 : 300,
    );
  };

  const handleAddressSelect = (address: Address) => {
    setValue('billing_first_name', address.first_name, { shouldValidate: true });
    setValue('billing_last_name', address.last_name, { shouldValidate: true });
    setValue('billing_phone', address.phone, { shouldValidate: true });
    setValue('billing_address_1', address.address_line1, { shouldValidate: true });
    setValue('billing_address_2', address.address_line2 || '', { shouldValidate: true });
    setValue('billing_city', address.city, { shouldValidate: true });
    setValue('billing_state', address.state || '', { shouldValidate: true });
    setValue('billing_postcode', address.postal_code, { shouldValidate: true });
    setValue('billing_country', address.country, { shouldValidate: true });
  };

  return (
    <div
      id="billing-form-section"
      ref={containerRef}
      className={cn('animate-in fade-in duration-700 billing-form-container', className)}
    >
      {/* Toggle Header */}
      <div
        id="billing-details-header"
        ref={headerRef}
        onClick={toggleOpen}
        className={cn(
          'flex items-center justify-between p-6 border transition-all duration-500 group bg-white',
          isOpen
            ? 'border-primary-400 shadow-xl shadow-primary-500/5'
            : 'border-zinc-100 hover:border-primary-400',
        )}
      >
        <div className="flex items-center gap-5">
          <div
            className={cn(
              'p-3 rounded-full transition-all duration-500',
              isOpen
                ? 'bg-primary-50 text-gray-900'
                : 'bg-zinc-50 text-zinc-400 group-hover:bg-primary-50 group-hover:text-gray-900',
            )}
          >
            <MapPin size={20} />
          </div>
          <div>
            <p
              className={cn(
                'text-[11px] font-black uppercase tracking-[0.2em] transition-colors',
                isOpen ? 'text-zinc-900' : 'text-zinc-500 group-hover:text-gray-900',
              )}
            >
              Billing Details{' '}
              <span className="text-primary-400 ml-2 hidden md:inline opacity-60">
                / PLEASE ENTER YOUR SHIPPING INFORMATION
              </span>
            </p>
          </div>
        </div>
        <ChevronDown
          size={18}
          className={cn(
            'transition-all duration-500',
            isOpen ? 'rotate-180 text-gray-900' : 'text-zinc-300 group-hover:text-gray-900',
          )}
        />
      </div>

      {/* Expandable Content */}
      <div
        className={cn(
          'overflow-hidden transition-all overflow-y-auto duration-700 ease-in-out border-x border-b border-zinc-100 bg-linear-to-b from-white to-zinc-50/20',
          isOpen
            ? 'max-h-200 opacity-100 p-8 visible'
            : 'max-h-0 opacity-0 p-0 invisible border-none',
        )}
      >
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xs font-black text-gray-800 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
              Contact Information
            </h3>
            <SelectAddressDialog onSelect={handleAddressSelect} />
          </div>

          <InputField
            label="Email address"
            type="email"
            required
            name="billing_email"
            placeholder="Email address"
            register={register}
            error={errors.billing_email?.message}
          />

          <div className="h-px bg-zinc-100/50 w-full" />

          <h3 className="text-xs font-black text-gray-800 uppercase tracking-widest flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
            Address Details
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <InputField
              label="First name"
              required
              name="billing_first_name"
              placeholder="First name"
              register={register}
              error={errors.billing_first_name?.message}
            />
            <InputField
              label="Last name"
              required
              name="billing_last_name"
              placeholder="Last name"
              register={register}
              error={errors.billing_last_name?.message}
            />
          </div>

          <InputField
            label="Company name (optional)"
            name="billing_company"
            placeholder="Company name"
            register={register}
          />

          <div className="space-y-2">
            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1">
              Country / Region <span className="text-primary-400 font-bold">*</span>
            </label>
            <div className="relative group">
              <select
                {...register('billing_country')}
                className={cn(
                  "w-full bg-white border p-4 rounded-none focus:outline-none transition-all text-sm font-bold appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22currentColor%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%20%2F%3E%3C%2Fsvg%3E')] bg-size-[1.2rem_1.2rem] bg-position-[right_1.2rem_center] bg-no-repeat pr-12 group-hover:border-zinc-300",
                  errors.billing_country
                    ? 'border-primary-400 focus:border-primary-400 focus:ring-1 focus:ring-primary-400/20'
                    : 'border-zinc-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20',
                )}
              >
                <option value="GB">United Kingdom (UK)</option>
                <option value="US">United States (US)</option>
                <option value="VN">Vietnam</option>
              </select>
            </div>
            {errors.billing_country && (
              <p className="text-xs text-primary-400 font-bold uppercase tracking-tight mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
                {errors.billing_country?.message}
              </p>
            )}
          </div>

          <InputField
            label="Street address"
            required
            name="billing_address_1"
            placeholder="House number and street name"
            register={register}
            error={errors.billing_address_1?.message}
          />
          <InputField
            label="Street address line 2 (optional)"
            name="billing_address_2"
            placeholder="Apartment, suite, unit, etc."
            register={register}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <InputField
              label="Town / City"
              required
              name="billing_city"
              placeholder="Town / City"
              register={register}
              error={errors.billing_city?.message}
            />
            <InputField
              label="County (Optional)"
              name="billing_state"
              placeholder="County"
              register={register}
            />
            <InputField
              label="Postcode"
              required
              name="billing_postcode"
              placeholder="Postcode"
              register={register}
              error={errors.billing_postcode?.message}
            />
          </div>

          <InputField
            label="Phone"
            type="tel"
            required
            name="billing_phone"
            placeholder="Phone number"
            register={register}
            error={errors.billing_phone?.message}
          />

          {/* Checkboxes */}
          <div className="pt-8 space-y-5 border-t border-zinc-100">
            <div ref={createAccountRef}>
              <label className="flex items-center gap-4 cursor-pointer group w-fit">
                <div className="relative w-5 h-5">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={createAccount}
                    onChange={handleCreateAccountToggle}
                  />
                  <div className="w-5 h-5 border border-zinc-200 rounded-none transition-all duration-300 bg-white peer-checked:bg-primary-500 peer-checked:border-primary-500 group-hover:border-primary-400" />
                  <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-300 text-white flex items-center justify-center">
                    <Check size={14} strokeWidth={4} />
                  </div>
                </div>
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest group-hover:text-gray-900 transition-all">
                  Create an account?
                </span>
              </label>
            </div>

            {createAccount && (
              <div className="animate-in fade-in slide-in-from-top-4 duration-500">
                <InputField
                  label="Account password"
                  type="password"
                  required
                  name="account_password"
                  placeholder="Password"
                  register={register}
                  error={errors.account_password?.message}
                />
              </div>
            )}

            <div ref={shippingToggleRef}>
              <label className="flex items-center gap-4 cursor-pointer group w-fit">
                <div className="relative w-5 h-5">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={shipToDifferent}
                    onChange={handleShippingToggle}
                  />
                  <div className="w-5 h-5 border border-zinc-200 rounded-none transition-all duration-300 bg-white peer-checked:bg-primary-500 peer-checked:border-primary-500 group-hover:border-primary-400" />
                  <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-300 text-white flex items-center justify-center">
                    <Check size={14} strokeWidth={4} />
                  </div>
                </div>
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest group-hover:text-gray-900 transition-all">
                  Ship to a different address?
                </span>
              </label>
            </div>

            <div
              ref={shippingRef}
              className={cn(
                'overflow-hidden transition-all duration-700 ease-in-out',
                shipToDifferent
                  ? 'max-h-[2000px] opacity-100 mt-8 pt-8 border-t border-dashed border-zinc-200 visible'
                  : 'max-h-0 opacity-0 p-0 m-0 invisible border-none',
              )}
            >
              <div className="space-y-8">
                <h3 className="text-xs font-black text-gray-800 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
                  Shipping Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <InputField
                    label="First name"
                    required={shipToDifferent}
                    name="shipping_first_name"
                    placeholder="First name"
                    register={register}
                    error={errors.shipping_first_name?.message}
                  />
                  <InputField
                    label="Last name"
                    required={shipToDifferent}
                    name="shipping_last_name"
                    placeholder="Last name"
                    register={register}
                    error={errors.shipping_last_name?.message}
                  />
                </div>

                <InputField
                  label="Company name (optional)"
                  name="shipping_company"
                  placeholder="Company name"
                  register={register}
                />

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1">
                    Country / Region{' '}
                    <span
                      className={cn('text-primary-400 font-bold', !shipToDifferent && 'hidden')}
                    >
                      *
                    </span>
                  </label>
                  <div className="relative group">
                    <select
                      {...register('shipping_country')}
                      className={cn(
                        "w-full bg-white border p-4 rounded-none focus:outline-none transition-all text-sm font-bold appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20fill%3D%22none%22%20viewBox%3D%220%200%2024%2024%22%20stroke%3D%22currentColor%22%3E%3Cpath%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%20stroke-width%3D%222%22%20d%3D%22M19%209l-7%207-7-7%22%20%2F%3E%3C%2Fsvg%3E')] bg-size-[1.2rem_1.2rem] bg-position-[right_1.2rem_center] bg-no-repeat pr-12 group-hover:border-zinc-300",
                        shipToDifferent && errors.shipping_country
                          ? 'border-primary-400 focus:border-primary-400 focus:ring-1 focus:ring-primary-400/20'
                          : 'border-zinc-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20',
                      )}
                    >
                      <option value="GB">United Kingdom (UK)</option>
                      <option value="US">United States (US)</option>
                      <option value="VN">Vietnam</option>
                    </select>
                  </div>
                  {shipToDifferent && errors.shipping_country && (
                    <p className="text-xs text-primary-400 font-bold uppercase tracking-tight mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
                      {errors.shipping_country?.message}
                    </p>
                  )}
                </div>

                <InputField
                  label="Street address"
                  required={shipToDifferent}
                  name="shipping_address_1"
                  placeholder="House number and street name"
                  register={register}
                  error={errors.shipping_address_1?.message}
                />
                <InputField
                  label="Street address line 2 (optional)"
                  name="shipping_address_2"
                  placeholder="Apartment, suite, unit, etc."
                  register={register}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <InputField
                    label="Town / City"
                    required={shipToDifferent}
                    name="shipping_city"
                    placeholder="Town / City"
                    register={register}
                    error={errors.shipping_city?.message}
                  />
                  <InputField
                    label="County (optional)"
                    name="shipping_state"
                    placeholder="County"
                    register={register}
                  />
                  <InputField
                    label="Postcode"
                    required={shipToDifferent}
                    name="shipping_postcode"
                    placeholder="Postcode"
                    register={register}
                    error={errors.shipping_postcode?.message}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
