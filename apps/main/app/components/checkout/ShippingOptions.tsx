'use client';

import type { CheckoutShippingOption } from '@/app/api/payment.api';
import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { UseFormRegister } from 'react-hook-form';

interface BillingFormProps {
  register: UseFormRegister<CheckoutFormData>;
  shippingOptions?: CheckoutShippingOption[];
  selectedShippingServiceId?: string;
  onShippingServiceChange?: (serviceId: string) => void;
  isShippingLoading?: boolean;
  isAddressReady?: boolean;
}

export default function ShippingOptions({
  register,
  shippingOptions = [],
  selectedShippingServiceId,
  onShippingServiceChange,
  isShippingLoading = false,
  isAddressReady = false,
}: BillingFormProps) {
  const selectedOption = shippingOptions.find(
    (option) => option.service.id === selectedShippingServiceId,
  );

  return (
    <div className="space-y-4 animate-in fade-in duration-700 pt-4">
      {/* Additional Info Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 mb-2">
          <h3 className="text-base font-semibold text-primary-400 uppercase tracking-[0.2em] lg:text-2xl">
            Shipping Method
          </h3>
          <div className="h-px grow bg-zinc-100" />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
            Select delivery option
          </label>
          <Select
            value={selectedShippingServiceId || undefined}
            onValueChange={onShippingServiceChange}
            disabled={!isAddressReady || isShippingLoading || shippingOptions.length === 0}
          >
            <SelectTrigger className="min-h-12 w-full rounded-none border-zinc-200 bg-white px-3 py-2 text-left text-sm focus:border-primary-500 focus:ring-0 focus:ring-offset-0 focus:outline-none data-[state=open]:border-primary-500 sm:h-12">
              {selectedOption ? (
                <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_4.75rem] items-center gap-2 pr-2 sm:grid-cols-[minmax(0,1fr)_5rem] sm:gap-4">
                  <span className="min-w-0 truncate whitespace-nowrap">
                    {selectedOption.carrier.name} - {selectedOption.service.name}
                    {selectedOption.service.id === shippingOptions[0]?.service.id
                      ? ' (Best value)'
                      : ''}
                  </span>
                  <span className="w-[4.75rem] shrink-0 text-right text-xs font-semibold text-primary-400 sm:w-20 sm:text-sm">
                    {selectedOption.total_price === 0
                      ? 'Free'
                      : `£${selectedOption.total_price.toFixed(2)}`}
                  </span>
                </div>
              ) : (
                <SelectValue
                  placeholder={
                    isAddressReady
                      ? isShippingLoading
                        ? 'Loading shipping options...'
                        : 'No shipping options available'
                      : 'Enter delivery address first'
                  }
                />
              )}
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)] rounded-none border-zinc-100 data-[state=open]:animate-none data-[state=closed]:animate-none data-[side=bottom]:translate-y-0 data-[side=top]:translate-y-0">
              {shippingOptions.map((option, index) => (
                <SelectItem
                  key={option.service.id}
                  value={option.service.id}
                  className="pr-3 [&>span:last-child]:block [&>span:last-child]:w-full [&>span:last-child]:min-w-0"
                >
                  <span className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_4.75rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_5rem] sm:gap-4">
                    <span className="min-w-0 truncate">
                      {option.carrier.name} - {option.service.name}
                      {index === 0 ? ' (Best value)' : ''}
                    </span>
                    <span className="w-[4.75rem] shrink-0 text-right text-xs font-semibold text-primary-400 sm:w-20 sm:text-sm">
                      {option.total_price === 0 ? 'Free' : `£${option.total_price.toFixed(2)}`}
                    </span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs font-medium text-zinc-400">
            We default to the best value option, but you can choose another available service.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
            Do we need additional instructions to find this address? (optional)
          </label>
          <textarea
            {...register('note')}
            name="note"
            className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 transition-all text-sm placeholder:text-gray-500 font-medium placeholder:text-zinc-300 min-h-25 resize-none"
            placeholder="Provide details such as building description, a nearby landmark, or other helpful information to ensure successful delivery."
          />
        </div>

        <div className="space-y-4 p-5 border border-dashed border-zinc-200 bg-zinc-50/50">
          <p className="text-xs font-semibold text-zinc-900 uppercase tracking-widest">
            What should we do if an item is out of stock?{' '}
            <span className="text-primary-400">*</span>
          </p>
          <div className="space-y-4">
            {[
              {
                value: 'REFUND_AND_SHIP_REMAINDER',
                label: 'Refund out of stock item and dispatch remainder',
              },
              { value: 'CONTACT_CUSTOMER', label: 'Wait for us to contact you' },
            ].map((opt) => (
              <label key={opt.value} className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center justify-center">
                  <input
                    type="radio"
                    value={opt.value}
                    {...register('out_of_stock_action')}
                    className="peer sr-only"
                  />
                  <div className="h-4 w-4 border border-zinc-300 rounded-full bg-white transition-all duration-200 peer-checked:border-primary-400" />
                  <div className="absolute h-2 w-2 rounded-full bg-primary-400 scale-0 peer-checked:scale-100 transition-transform duration-200" />
                </div>
                <span className="text-xs font-medium uppercase tracking-tight text-gray-500 group-hover:text-gray-900 transition-colors">
                  {opt.label}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
