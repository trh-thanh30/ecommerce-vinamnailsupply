'use client';

import { CheckoutFormData } from '@/app/schema/billingform.schema';
import { UseFormRegister } from 'react-hook-form';

interface BillingFormProps {
  register: UseFormRegister<CheckoutFormData>;
}

export default function ShippingOptions({ register }: BillingFormProps) {
  return (
    <div className="space-y-4 animate-in fade-in duration-700 pt-4">
      {/* Additional Info Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 mb-2">
          <h3 className="text-base font-semibold text-primary-400 uppercase tracking-[0.2em] lg:text-2xl">
            Additional Information
          </h3>
          <div className="h-px grow bg-zinc-100" />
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
              { id: 'refund', label: 'Refund out of stock item and dispatch remainder' },
              { id: 'contact', label: 'Wait for us to contact you' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center justify-center">
                  <input
                    type="radio"
                    name="stock_pref"
                    className="peer sr-only"
                    defaultChecked={opt.id === 'refund'}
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
