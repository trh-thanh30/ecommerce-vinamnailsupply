'use client';

import { Address } from '@/app/api/address.api';
import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { cn } from '@/lib/utils';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { AddressFormFieldNames, CommonAddressForm, InputField } from '../address/CommonAddressForm';
import { SelectAddressDialog } from './SelectAddressDialog';

interface BillingFormProps {
  className?: string;
  register: UseFormRegister<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
  setValue: UseFormSetValue<CheckoutFormData>;
  shipToDifferent: boolean;
  setShipToDifferent: (val: boolean) => void;
}

export default function BillingForm({
  className,
  register,
  errors,
  setValue,
  shipToDifferent,
  setShipToDifferent,
}: BillingFormProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const shippingRef = useRef<HTMLDivElement>(null);
  const shippingToggleRef = useRef<HTMLDivElement>(null);

  // Auto-open form if there are errors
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
        const offsetPosition = elementPosition - headerHeight - 20;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    }, 350);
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
    setValue('billing_email', address.email || '', { shouldValidate: true });
    setValue('billing_address_id', address.id, { shouldValidate: true });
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

  const billingFieldNames: AddressFormFieldNames<CheckoutFormData> = {
    email: 'billing_email',
    first_name: 'billing_first_name',
    last_name: 'billing_last_name',
    phone: 'billing_phone',
    address_line1: 'billing_address_1',
    address_line2: 'billing_address_2',
    city: 'billing_city',
    state: 'billing_state',
    postal_code: 'billing_postcode',
    country: 'billing_country',
    company: 'billing_company',
  };

  const shippingFieldNames: AddressFormFieldNames<CheckoutFormData> = {
    first_name: 'shipping_first_name',
    last_name: 'shipping_last_name',
    phone: 'shipping_phone',
    address_line1: 'shipping_address_1',
    address_line2: 'shipping_address_2',
    city: 'shipping_city',
    state: 'shipping_state',
    postal_code: 'shipping_postcode',
    country: 'shipping_country',
    company: 'shipping_company',
  };

  return (
    <div
      id="billing-form-section"
      ref={containerRef}
      className={cn(
        'animate-in fade-in duration-700 billing-form-container transition-all bg-white',
        isOpen
          ? 'border border-primary-400 shadow-xl shadow-primary-500/5'
          : 'border border-zinc-100 hover:border-primary-400',
        className,
      )}
    >
      {/* Toggle Header */}
      <div
        id="billing-details-header"
        ref={headerRef}
        onClick={toggleOpen}
        className={cn(
          'flex items-center justify-between p-6 transition-all duration-500 group cursor-pointer',
          isOpen ? 'border-b border-primary-100/50' : '',
        )}
      >
        <div className="flex items-center gap-5">
          <div
            className={cn(
              'p-3 rounded-full transition-all duration-500 bg-primary-50',
              isOpen ? 'text-primary-500' : 'text-primary-400 group-hover:text-primary-500',
            )}
          >
            <MapPin size={20} />
          </div>
          <div>
            <p
              className={cn(
                'text-xs font-semibold uppercase tracking-[0.2em] transition-all duration-400',
                isOpen ? 'text-primary-500' : 'text-zinc-500 group-hover:text-primary-500',
              )}
            >
              Billing Details{' '}
              <span className="text-primary-400 uppercase ml-2 hidden md:inline">
                - Please enter your shipping information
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
          'overflow-hidden transition-all duration-700 ease-in-out bg-linear-to-b from-white to-zinc-50/20',
          isOpen ? 'max-h-500 opacity-100 p-8 visible' : 'max-h-0 opacity-0 p-0 invisible',
        )}
      >
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xs text-primary-400 font-semibold uppercase tracking-widest flex items-center gap-2">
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

          <CommonAddressForm
            register={register}
            errors={errors}
            setValue={setValue}
            fieldNames={billingFieldNames}
          />

          {/* Checkboxes */}
          <div className="pt-8 space-y-5 border-t border-zinc-100">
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
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest group-hover:text-gray-900 transition-all">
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
                <h3 className="text-xs font-semibold text-primary-400 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
                  Shipping Information
                </h3>

                <CommonAddressForm
                  register={register}
                  errors={errors}
                  setValue={setValue}
                  fieldNames={shippingFieldNames}
                  showSearch={false}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
