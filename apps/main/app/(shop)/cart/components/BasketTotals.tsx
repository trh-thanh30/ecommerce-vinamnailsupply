'use client';

import { useCart } from '@/app/hooks/useCart';
import { useVatSetting } from '@/app/hooks/useVatSetting';
import { getVatLabel, isVatVisible, normalizeVatRate } from '@repo/shared';
import { useState } from 'react';
import { CalculateShippingDialog } from './CalculateShippingDialog';
import ContinueShoppingButton from './ContinueShoppingButton';
import ProcessToCheckoutButton from './ProcessToCheckoutButton';
import ShippingPromoSlider from './ShippingPromoSlider';

export default function BasketTotals() {
  const {
    getSelectedItemCount,
    getSelectedTotalPrice,
    getSelectedShippingQuoteItems,
    getShippingQuoteItems,
    items,
    selectedItemIds,
  } = useCart();
  const { data: vatSetting } = useVatSetting();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const subtotal = getSelectedTotalPrice();
  const showVat = isVatVisible(vatSetting);
  const selection = selectedItemIds === null ? items.map((item) => item.id) : selectedItemIds;
  const vatAmount = showVat
    ? roundMoney(
        items
          .filter((item) => (selection || []).includes(item.id))
          .reduce(
            (totalVat, item) =>
              totalVat + calculateIncludedVatRaw(item.price * item.quantity, vatSetting?.vat_rate),
            0,
          ),
      )
    : 0;
  const total = subtotal;
  const vatLabel = getVatLabel(vatSetting);
  const hasNoFreeShippingItems = getSelectedShippingQuoteItems().some(
    (item) => item.product.no_free_shipping,
  );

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
              <p className="font-semibold text-zinc-400 uppercase text-xs">
                Calculated at checkout
              </p>
              <p className="text-xs text-zinc-400 font-medium mt-1">Estimate UK rates below</p>
            </div>
          </div>
          <div className="flex justify-end mt-2">
            <button
              onClick={() => setIsDialogOpen(true)}
              className="text-xs font-semibold text-primary-400 uppercase underline hover:text-primary-600 transition-colors"
            >
              Estimate shipping
            </button>
          </div>
        </div>

        <div className="pt-6 border-t-2 border-zinc-100">
          {showVat && (
            <div className="mb-5 flex justify-between items-center text-sm">
              <span className="text-zinc-500 font-medium">{vatLabel}</span>
              <span className="text-gray-900 font-semibold text-base">£{vatAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between items-end">
            <span className="text-xl sm:text-2xl text-primary-400 font-semibold uppercase tracking-widest">
              Total
            </span>
            <div className="text-right">
              <span className="text-2xl sm:text-3xl text-primary-400 font-semibold tracking-wider">
                £{total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        <ProcessToCheckoutButton className="mt-8 w-full py-3 text-xs" />

        <ContinueShoppingButton
          className="mt-3 w-full py-3 text-xs"
          variant="outline"
          showIcon={false}
        />

        <ShippingPromoSlider subtotal={subtotal} hasNoFreeShippingItems={hasNoFreeShippingItems} />
      </div>

      <CalculateShippingDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        cartItems={getShippingQuoteItems()}
        subtotal={subtotal}
      />
    </div>
  );
}

function calculateIncludedVatRaw(grossAmount: number, vatRate: number | string | null | undefined) {
  const gross = Number(grossAmount);
  const rate = normalizeVatRate(vatRate);

  if (!Number.isFinite(gross) || gross <= 0 || rate <= 0) {
    return 0;
  }

  return (gross * rate) / (100 + rate);
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
