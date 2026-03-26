'use client';

import React, { useState } from 'react';
import { useCart } from '@/app/hooks/useCart';
import ProcessToCheckoutButton from './ProcessToCheckoutButton';
import ContinueShoppingButton from './ContinueShoppingButton';
import PromoCode from './PromoCode';
import { CalculateShippingDialog } from './CalculateShippingDialog';

export default function BasketTotals() {
  const { getSelectedItemCount, getSelectedTotalPrice, shippingFee, shippingAddress } = useCart();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const subtotal = getSelectedTotalPrice();
  const total = subtotal + shippingFee;

  return (
    <div className="bg-white p-6 md:p-8 shadow-sm h-full flex flex-col">
      {/* Basket totals heading */}
      <h2 className="text-lg text-primary-400 mb-6 uppercase font-semibold border-b-2 border-zinc-100 pb-4 tracking-tight flex justify-between items-center">
        <span>Basket totals</span>
        <span className="text-xs font-normal normal-case text-gray-400">
          {getSelectedItemCount()} item(s) selected
        </span>
      </h2>

      <div className="space-y-5">
        <div className="flex justify-between items-center text-sm">
          <span className="text-zinc-500 uppercase tracking-wider font-medium">Subtotal</span>
          <span className="text-gray-900 font-semibold text-base">£{subtotal.toFixed(2)}</span>
        </div>

        <div className="pt-5 border-t border-zinc-100">
          <div className="flex justify-between items-start mb-3">
            <span className="text-zinc-500 uppercase tracking-wider font-medium text-sm pt-0.5">
              Shipping
            </span>
            <div className="text-right">
              {shippingFee === 0 ? (
                <p className="font-semibold text-gray-900 uppercase text-xs">Free Shipping</p>
              ) : (
                <p className="font-semibold text-gray-900 uppercase text-xs">
                  £{shippingFee.toFixed(2)}
                </p>
              )}
              <p className="text-xs text-zinc-400 font-medium mt-1">
                {shippingAddress
                  ? `Shipping to ${shippingAddress.area ? `${shippingAddress.area}, ` : ''}${shippingAddress.country}`
                  : 'Shipping to United Kingdom'}
              </p>
            </div>
          </div>
          <div className="flex justify-end mt-2">
            <button
              onClick={() => setIsDialogOpen(true)}
              className="text-xs font-semibold text-primary-400 uppercase underline hover:text-primary-600 transition-colors"
            >
              Calculate shipping
            </button>
          </div>
        </div>

        <div className="pt-6 border-t-2 border-zinc-100">
          <div className="flex justify-between items-end">
            <span className="font-semibold text-zinc-900 uppercase text-base tracking-widest">
              Total
            </span>
            <div className="text-right">
              <span className="text-3xl font-semibold text-gray-900 tracking-tighter leading-none">
                £{total.toFixed(2)}
              </span>
              <p className="text-xs text-zinc-400 font-semibold uppercase mt-1.5 tracking-wider">
                Includes £{(total * 0.2).toFixed(2)} VAT
              </p>
            </div>
          </div>
        </div>

        <ProcessToCheckoutButton className="mt-8 w-full py-3 text-xs" />

        <ContinueShoppingButton
          className="mt-3 w-full py-3 text-xs border-zinc-200! text-zinc-600! hover:bg-zinc-50! hover:text-zinc-900!"
          variant="outline"
          showIcon={false}
        />

        <PromoCode />
      </div>

      <CalculateShippingDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        orderValue={subtotal}
      />
    </div>
  );
}
