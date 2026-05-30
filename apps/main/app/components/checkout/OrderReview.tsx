'use client';

import { shippingApi } from '@/app/api/shipping.api';
import FallbackImage from '@/app/components/ui/FallbackImage';
import { useCart } from '@/app/hooks/useCart';
import { calculateIncludedVat } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';
import { ShippingPolicyDialog } from './ShippingPolicyDialog';

export default function OrderReview({
  previewData,
  isPreviewLoading,
  appliedCouponCode,
  appliedCouponDiscount = 0,
  loyaltyDiscount = 0,
  loyaltyPoints = 0,
  shippingDestinationLabel,
}: {
  previewData?: {
    subtotal: number;
    discountAmount: number;
    bulkDiscountAmount: number;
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
  appliedCouponCode?: string;
  appliedCouponDiscount?: number;
  loyaltyDiscount?: number;
  loyaltyPoints?: number;
  shippingDestinationLabel?: string;
}) {
  const { items, selectedItemIds, getSelectedSubtotalPrice, getSelectedDiscountAmount } = useCart();

  const selection = selectedItemIds === null ? items.map((i) => i.id) : selectedItemIds;
  const selectedItems = items.filter((item) => (selection || []).includes(item.id));
  const subtotal = previewData?.subtotal ?? getSelectedSubtotalPrice();
  const activeLoyaltyDiscount = previewData?.loyaltyRedemption?.discount_amount ?? loyaltyDiscount;
  const bulkDiscount = previewData?.bulkDiscountAmount ?? getSelectedDiscountAmount();
  const couponDiscount = previewData
    ? Math.max(0, previewData.discountAmount - bulkDiscount - activeLoyaltyDiscount)
    : appliedCouponDiscount;
  const totalDiscount = bulkDiscount + couponDiscount + activeLoyaltyDiscount;
  const total = previewData?.totalAmount ?? Math.max(0, subtotal - totalDiscount);
  const originalTotal = total + totalDiscount;
  const hasDiscountedTotal = totalDiscount > 0 && originalTotal > total;
  const couponCode = previewData?.coupon_code ?? appliedCouponCode;
  const effectiveLoyaltyPoints = previewData?.loyaltyRedemption?.effective_points ?? loyaltyPoints;
  const vatAmount =
    previewData?.vatAmount ??
    selectedItems.reduce(
      (totalVat, item) => totalVat + calculateIncludedVat(item.line_total, item.tax_category?.rate),
      0,
    );
  const showVat = vatAmount > 0;
  const { data: shippingSetting } = useQuery({
    queryKey: ['shipping', 'settings'],
    queryFn: shippingApi.getSetting,
    staleTime: 5 * 60 * 1000,
  });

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
                  <FallbackImage
                    src={item.image}
                    alt={item.name}
                    fill
                    fallbackVariant="thumbnail"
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
                  {item.applied_discount && item.line_discount_amount > 0 && (
                    <p className="text-[11px] font-medium text-primary-400">
                      Bulk discount: {item.applied_discount.discount_value}% saved £
                      {item.line_discount_amount.toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
              <span className="text-base font-semibold text-gray-900">
                {item.line_discount_amount > 0 && (
                  <span className="mr-2 text-xs font-medium text-zinc-400 line-through">
                    £{item.line_subtotal.toFixed(2)}
                  </span>
                )}
                £{item.line_total.toFixed(2)}
              </span>
            </div>
          ))}
        </div>

        {/* Summary Totals */}
        <div className="space-y-4 pt-6 border-t border-zinc-100">
          <div className="flex justify-between text-xs font-medium text-zinc-500 uppercase tracking-widest">
            <span>Subtotal</span>
            <span className="text-base font-semibold text-gray-900">£{subtotal.toFixed(2)}</span>
          </div>

          {couponCode && couponDiscount > 0 && (
            <div className="flex justify-between text-xs font-medium text-primary-400 uppercase tracking-widest animate-in fade-in slide-in-from-right-4 duration-500">
              <span>Discount ({couponCode})</span>
              <span className="text-base font-semibold">-£{couponDiscount.toFixed(2)}</span>
            </div>
          )}

          {bulkDiscount > 0 && (
            <div className="flex justify-between text-xs font-medium text-primary-400 uppercase tracking-widest animate-in fade-in slide-in-from-right-4 duration-500">
              <span>Bulk discount</span>
              <span className="text-base font-semibold">-£{bulkDiscount.toFixed(2)}</span>
            </div>
          )}

          {activeLoyaltyDiscount > 0 && (
            <div className="flex justify-between text-xs font-medium text-primary-400 uppercase tracking-widest animate-in fade-in slide-in-from-right-4 duration-500">
              <span>Points ({effectiveLoyaltyPoints})</span>
              <span className="text-base font-semibold">-£{activeLoyaltyDiscount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between items-start text-xs pt-4 border-t border-zinc-50">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-500 uppercase tracking-widest">
              Shipping
              <ShippingPolicyDialog setting={shippingSetting} />
            </span>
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
              ) : isPreviewLoading ? (
                <p className="text-[11px] text-zinc-400 font-medium italic">
                  Calculating delivery...
                </p>
              ) : (
                <p className="text-[11px] text-zinc-400 font-medium italic">
                  Calculated after delivery address
                </p>
              )}
              {previewData && shippingDestinationLabel && (
                <p className="text-[11px] text-zinc-400 font-medium mt-1 uppercase tracking-tight">
                  to {shippingDestinationLabel}
                </p>
              )}
              {previewData && isPreviewLoading && (
                <p className="text-[10px] text-zinc-400 font-medium mt-1 uppercase tracking-tight">
                  Updating...
                </p>
              )}
            </div>
          </div>

          {showVat && (
            <div className="flex justify-between text-xs font-medium text-zinc-500">
              <span className="uppercase tracking-widest">Included VAT</span>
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
