'use client';

import { useCart } from '@/app/hooks/useCart';
import { useVatSetting } from '@/app/hooks/useVatSetting';
import { cn } from '@/lib/utils';
import { getVatLabel, isVatVisible, normalizeVatRate } from '@repo/shared';
import Image from 'next/image';

export default function OrderReview({
  previewData,
  isPreviewLoading,
}: {
  previewData?: {
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    vatAmount?: number;
    totalAmount: number;
    coupon_code: string | null;
    loyaltyRedemption: {
      effective_points: number;
      discount_amount: number;
    } | null;
  } | null;
  isPreviewLoading?: boolean;
}) {
  const { items, selectedItemIds, getSelectedTotalPrice } = useCart();
  const { data: vatSetting } = useVatSetting();

  const selection = selectedItemIds === null ? items.map((i) => i.id) : selectedItemIds;
  const selectedItems = items.filter((item) => (selection || []).includes(item.id));
  const subtotal = previewData?.subtotal ?? getSelectedTotalPrice();
  const total = previewData?.totalAmount ?? subtotal;
  const loyaltyDiscount = previewData?.loyaltyRedemption?.discount_amount ?? 0;
  const couponDiscount = previewData
    ? Math.max(0, previewData.discountAmount - loyaltyDiscount)
    : 0;
  const totalDiscount = couponDiscount + loyaltyDiscount;
  const originalTotal = previewData ? total + totalDiscount : total;
  const hasDiscountedTotal = previewData && totalDiscount > 0 && originalTotal > total;
  const showVat = isVatVisible(vatSetting);
  const vatAmount = showVat
    ? (previewData?.vatAmount ??
      selectedItems.reduce(
        (totalVat, item) =>
          totalVat + calculateIncludedVatRaw(item.price * item.quantity, vatSetting?.vat_rate),
        0,
      ))
    : 0;
  const vatLabel = getVatLabel(vatSetting);

  return (
    <div className="bg-white p-0 space-y-8 animate-in fade-in zoom-in-95 duration-700">
      <div className="flex items-center gap-4 mb-2">
        <h3 className="text-base lg:text-2xl font-semibold text-primary-400 uppercase tracking-[0.2em] text-center w-full">
          Your Order
        </h3>
      </div>

      <div className="space-y-6">
        {/* Table Head */}
        <div className="flex justify-between pb-4 border-b border-zinc-200 text-xs font-medium uppercase tracking-widest text-zinc-400">
          <span>Product</span>
          <span>Subtotal</span>
        </div>

        {/* Product Items */}
        <div className="max-h-100 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
          {selectedItems.map((item) => (
            <div key={item.id} className="flex justify-between items-start gap-4 py-2 group">
              <div className="flex gap-4">
                <div className="relative w-16 h-16 bg-white border border-zinc-100 overflow-hidden shrink-0 group-hover:border-zinc-200 transition-colors duration-300">
                  <Image
                    src={item.image || 'https://placehold.co/200x200?text=No+Image'}
                    alt={item.name}
                    fill
                    className="object-contain p-2 group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-0 right-0 bg-primary-500 text-white text-[10px] font-bold px-1.5 py-0.5">
                    ×{item.quantity}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-gray-900 leading-tight group-hover:text-primary-400 transition-colors duration-300 line-clamp-2 uppercase">
                    {item.name}
                  </p>
                  {item.variant_name && (
                    <p className="text-xs text-zinc-400 uppercase tracking-wider font-medium line-clamp-1">
                      Variant: {item.variant_name}
                    </p>
                  )}
                  <p className="text-xs text-zinc-400 uppercase tracking-wider font-medium">
                    Qty: {item.quantity}
                  </p>
                </div>
              </div>
              <span className="text-base font-semibold text-gray-900">
                £{(item.price * item.quantity).toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        {/* Summary Totals */}
        <div
          className={cn(
            'space-y-4 pt-6 border-t border-zinc-100',
            isPreviewLoading && 'animate-pulse opacity-50',
          )}
        >
          <div className="flex justify-between text-xs font-medium text-zinc-500 uppercase tracking-widest">
            <span>Subtotal</span>
            <span className="text-base font-semibold text-gray-900">£{subtotal.toFixed(2)}</span>
          </div>

          {previewData && couponDiscount > 0 && (
            <div className="flex justify-between text-xs font-medium text-primary-400 uppercase tracking-widest animate-in fade-in slide-in-from-right-4 duration-500">
              <span>Discount ({previewData.coupon_code})</span>
              <span className="text-base font-semibold">-£{couponDiscount.toFixed(2)}</span>
            </div>
          )}

          {previewData && loyaltyDiscount > 0 && (
            <div className="flex justify-between text-xs font-medium text-primary-400 uppercase tracking-widest animate-in fade-in slide-in-from-right-4 duration-500">
              <span>Points ({previewData.loyaltyRedemption?.effective_points})</span>
              <span className="text-base font-semibold">-£{loyaltyDiscount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between items-start text-xs pt-4 border-t border-zinc-50">
            <span className="font-medium text-zinc-500 uppercase tracking-widest">Shipping</span>
            <div className="text-right">
              {previewData ? (
                previewData.shippingFee === 0 ? (
                  <p className="text-primary-400 font-bold uppercase text-[11px] tracking-widest bg-primary-50 px-2 py-0.5 inline-block border border-primary-100">
                    Free Shipping
                  </p>
                ) : (
                  <p className="text-gray-900 font-semibold text-base tracking-tight">
                    £{previewData.shippingFee.toFixed(2)}
                  </p>
                )
              ) : (
                <p className="text-[11px] text-zinc-400 font-medium italic">
                  Calculated at next step
                </p>
              )}
              <p className="text-[11px] text-zinc-400 font-medium mt-1 uppercase tracking-tight">
                to United Kingdom
              </p>
            </div>
          </div>

          {showVat && (
            <div className="flex justify-between text-xs font-medium text-zinc-500">
              <span>{vatLabel}</span>
              <span className="text-base font-semibold text-gray-900">£{vatAmount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between items-end pt-6 border-t border-zinc-100 text-zinc-900">
            <span className="text-3xl text-primary-400 font-semibold uppercase tracking-widest">
              Total
            </span>
            <div className="text-right">
              {hasDiscountedTotal && (
                <p className="text-lg sm:text-xl font-semibold tracking-wider text-zinc-400 line-through decoration-2 decoration-zinc-400">
                  £{originalTotal.toFixed(2)}
                </p>
              )}
              <p className="text-3xl sm:text-4xl text-primary-400 font-semibold tracking-wider">
                £{total.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>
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
