'use client';

import { useCart } from '@/app/hooks/useCart';
import { calculateIncludedVat } from '@repo/shared';
import { useState } from 'react';
import { CalculateShippingDialog } from './CalculateShippingDialog';
import ContinueShoppingButton from './ContinueShoppingButton';
import ProcessToCheckoutButton from './ProcessToCheckoutButton';
import ShippingPromoSlider from './ShippingPromoSlider';

export default function BasketTotals() {
  const {
    getSelectedItemCount,
    getSelectedSubtotalPrice,
    getSelectedDiscountAmount,
    getSelectedTotalPrice,
    getSelectedShippingQuoteItems,
    getShippingQuoteItems,
    items,
    selectedItemIds,
  } = useCart();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const subtotal = getSelectedSubtotalPrice();
  const discountAmount = getSelectedDiscountAmount();
  const selection = selectedItemIds === null ? items.map((item) => item.id) : selectedItemIds;
  const vatAmount = roundMoney(
    items
      .filter((item) => (selection || []).includes(item.id))
      .reduce(
        (totalVat, item) =>
          totalVat + calculateIncludedVat(item.line_total, item.tax_category?.rate),
        0,
      ),
  );
  const showVat = vatAmount > 0;
  const total = getSelectedTotalPrice();
  const hasNoFreeShippingItems = getSelectedShippingQuoteItems().some(
    (item) => item.product.no_free_shipping,
  );

  return (
    <div className="flex h-full flex-col bg-white p-6 shadow-sm md:p-8">
      <h2 className="mb-6 flex items-center justify-between border-b-2 border-zinc-100 pb-4 text-lg font-semibold uppercase tracking-tight text-primary-400">
        <span>Basket totals</span>
        <span className="text-xs font-normal normal-case text-gray-400">
          {getSelectedItemCount()} item(s) selected
        </span>
      </h2>

      <div className="space-y-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium uppercase tracking-wider text-zinc-500">Subtotal</span>
          <span className="text-base font-semibold text-gray-900">£{subtotal.toFixed(2)}</span>
        </div>

        {discountAmount > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium uppercase tracking-wider text-primary-400">
              Bulk discount
            </span>
            <span className="text-base font-semibold text-primary-400">
              -£{discountAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="border-t border-zinc-100 pt-5">
          <div className="mb-3 flex items-start justify-between">
            <span className="pt-0.5 text-sm font-medium uppercase tracking-wider text-zinc-500">
              Shipping
            </span>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase text-zinc-400">
                Calculated at checkout
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-400">Estimate UK rates below</p>
            </div>
          </div>
          <div className="mt-2 flex justify-end">
            <button
              onClick={() => setIsDialogOpen(true)}
              className="text-xs font-semibold uppercase text-primary-400 underline transition-colors hover:text-primary-600"
            >
              Estimate shipping
            </button>
          </div>
        </div>

        <div className="border-t-2 border-zinc-100 pt-6">
          {showVat && (
            <div className="mb-5 flex items-center justify-between text-sm">
              <span className="font-medium text-zinc-500">VAT</span>
              <span className="text-base font-semibold text-gray-900">£{vatAmount.toFixed(2)}</span>
            </div>
          )}
          <div className="flex items-end justify-between">
            <span className="text-xl font-semibold uppercase tracking-widest text-primary-400 sm:text-2xl">
              Total
            </span>
            <div className="text-right">
              <span className="text-2xl font-semibold tracking-wider text-primary-400 sm:text-3xl">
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

        <ShippingPromoSlider subtotal={total} hasNoFreeShippingItems={hasNoFreeShippingItems} />
      </div>

      <CalculateShippingDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        cartItems={getShippingQuoteItems()}
        subtotal={total}
      />
    </div>
  );
}

function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
