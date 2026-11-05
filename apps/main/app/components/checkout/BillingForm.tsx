'use client';

import { CustomToggleCard } from './CouponLoginToggles';
import { Address } from '@/app/api/address.api';
import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { cn } from '@/lib/utils';
import { MapPin, Truck, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';
import { AddressFormFieldNames, CommonAddressForm } from '../address/CommonAddressForm';
import { SelectAddressDialog } from './SelectAddressDialog';

interface BillingFormProps {
  className?: string;
  register: UseFormRegister<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
  setValue: UseFormSetValue<CheckoutFormData>;
  shipToDifferent: boolean;
  setShipToDifferent?: (val: boolean) => void;
}

export default function BillingForm({
  className,
  register,
  errors,
  setValue,
  shipToDifferent,
}: BillingFormProps) {
  const [isOpen, setIsOpen] = useState(false);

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
    setIsOpen((currentIsOpen) => !currentIsOpen);
  };

  const handleAddressSelect = (address: Address) => {
    if (address.email) {
      setValue('billing_email', address.email, { shouldValidate: true });
    }
    setValue('billing_address_id', address.id, { shouldValidate: true });
    setValue('billing_company', address.company || '', { shouldValidate: true });
    setValue('billing_first_name', address.first_name, { shouldValidate: true });
    setValue('billing_last_name', address.last_name, { shouldValidate: true });
    setValue('billing_receiver_name', address.receiver_name || '', { shouldValidate: true });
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
    receiver_name: 'billing_receiver_name',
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
    receiver_name: 'shipping_receiver_name',
  };

  const content = (
    <div className="space-y-8 bg-linear-to-b from-white to-zinc-50/20 p-4 md:p-8">
      <div className="flex justify-start">
        <SelectAddressDialog onSelect={handleAddressSelect} />
      </div>

      <CommonAddressForm
        inputFocusClassName="focus:border-primary-500"
        focusRing={false}
        register={register}
        errors={errors}
        setValue={setValue}
        fieldNames={billingFieldNames}
        fieldsHeader={
          <h3 className="text-xs text-primary-400 font-medium uppercase tracking-widest flex items-center gap-2">
            <User size={14} className="shrink-0" />
            Contact Information
          </h3>
        }
      />

      {/* Checkboxes */}
      <div className="pt-8 space-y-5 border-t border-zinc-100">
        <div
          aria-hidden={!shipToDifferent}
          inert={shipToDifferent ? undefined : true}
          className={cn(
            'grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none',
            shipToDifferent
              ? 'grid-rows-[1fr] opacity-100'
              : 'pointer-events-none grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="mt-8 space-y-8 border-t border-dashed border-zinc-200 pt-8">
              <h3 className="text-xs font-medium text-primary-400 uppercase tracking-widest flex items-center gap-2">
                <Truck size={14} className="shrink-0" />
                Shipping Information
              </h3>

              <CommonAddressForm
                inputFocusClassName="focus:border-primary-500"
                focusRing={false}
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
  );

  return (
    <CustomToggleCard
      id="billing-form-section"
      className={cn('billing-form-container', isOpen && 'shadow-xl shadow-primary-50', className)}
      icon={MapPin}
      title="Billing Details"
      linkText="- Please enter your shipping information"
      isOpen={isOpen}
      onToggle={toggleOpen}
      duration={700}
      contentClassName="p-0"
    >
      {content}
    </CustomToggleCard>
  );
}
