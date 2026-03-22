'use client';

import React, { useState } from 'react';
import ToggleCard from './ToggleCard';

interface PaymentOption {
  id: string;
  title: string;
  description: string;
  icons?: string[];
}

const paymentOptions: PaymentOption[] = [
  {
    id: 'square_credit_card',
    title: 'Credit Card or Debit Card',
    description: 'Pay securely using your credit card or Debit Card.',
    icons: [
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-visa.svg',
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-mastercard.svg',
      'https://www.hollywoodnailssupply.co.uk/wp-content/plugins/woocommerce-square/build/images/card-amex.svg',
    ],
  },
  {
    id: 'stripe',
    title: 'Stripe',
    description: 'Unified, global payments to grow your revenue',
    icons: [
      // stripe logo
    ],
  },
  {
    id: 'cod',
    title: 'Cash on Delivery (COD)',
    description: 'Pay with cash upon delivery of your order.',
    icons: [
      // cod logo
    ],
  },
];

export default function PaymentSection() {
  const [selectedMethod, setSelectedMethod] = useState('square_credit_card');

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-1000">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-base lg:text-lg font-black text-gray-900 uppercase tracking-tight">
          Payment Methods
        </h3>
        <div className="h-px grow bg-zinc-100" />
      </div>

      <div className="space-y-4">
        {paymentOptions.map((option) => (
          <ToggleCard
            key={option.id}
            id={option.id}
            title={option.title}
            description={option.description}
            icons={option.icons}
            isSelected={selectedMethod === option.id}
            onSelect={setSelectedMethod}
          />
        ))}
      </div>

      <div className="p-6 bg-zinc-50/50 rounded-none border border-zinc-100 border-dashed space-y-4">
        <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest text-center leading-relaxed">
          Your personal data will be used to process your order, support your experience throughout
          this website.
        </p>
        <label className="flex items-center gap-3 group cursor-pointer justify-center">
          <div className="relative flex items-center">
            <input type="checkbox" className="peer sr-only" />
            <div className="h-4 w-4 border border-zinc-200 rounded-none peer-checked:bg-color-primary-500 peer-checked:border-color-primary-500 transition-all duration-300" />
            <svg
              className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 top-0.5 left-0.5 transition-opacity duration-300"
              stroke="currentColor"
              strokeWidth="3"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span className="text-xs font-bold text-zinc-900 group-hover:text-gray-900 transition-colors uppercase tracking-widest">
            Subscribe to our newsletter
          </span>
        </label>
      </div>
    </div>
  );
}
