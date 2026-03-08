'use client';

import React from 'react';

export default function ShippingOptions() {
  return (
    <div className="space-y-4 animate-in fade-in duration-700 pt-4">
      {/* Additional Info Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 mb-2">
          <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-widest">
            Additional Information
          </h3>
          <div className="h-px flex-grow bg-zinc-100" />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
            Order notes (optional)
          </label>
          <textarea
            className="w-full bg-white border border-gray-200 p-3 rounded-none focus:outline-none focus:border-zinc-900 transition-all text-xs font-medium placeholder:text-gray-300 min-h-[100px] resize-none"
            placeholder="Notes about your order, e.g. special notes for delivery."
          />
        </div>

        <div className="space-y-4 p-5 border border-dashed border-gray-200 bg-zinc-50/50">
          <p className="text-[10px] font-bold text-zinc-900 uppercase tracking-widest">
            What should we do if an item is out of stock? <span className="text-pink-500">*</span>
          </p>
          <div className="space-y-3">
            {[
              { id: 'refund', label: 'Refund out of stock item and dispatch remainder' },
              { id: 'contact', label: 'Wait for us to contact you' },
            ].map((opt) => (
              <label key={opt.id} className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="radio"
                  name="stock_pref"
                  className="peer sr-only"
                  defaultChecked={opt.id === 'refund'}
                />
                <div className="h-4 w-4 border border-zinc-300 rounded-full peer-checked:border-pink-600 peer-checked:border-[5px] transition-all duration-200 bg-white" />
                <span className="text-[10px] font-bold uppercase tracking-tight text-zinc-500 group-hover:text-pink-600 transition-colors">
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
