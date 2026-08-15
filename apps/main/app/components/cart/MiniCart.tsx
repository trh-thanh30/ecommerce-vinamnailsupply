'use client';

import { useCart } from '@/app/hooks/useCart';
import FallbackImage from '@/app/components/ui/FallbackImage';
import { formatPrice } from '@/lib/utils';
import { X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function MiniCart() {
  const {
    items,
    getTotalPrice,
    getSubtotalPrice,
    getDiscountAmount,
    removeItem,
    setSelectedItems,
  } = useCart();
  const router = useRouter();

  const handleCheckout = () => {
    if (items.length > 0) {
      setSelectedItems(items.map((item) => item.id));
      window.setTimeout(() => {
        router.push('/checkout');
      }, 100);
    }
  };

  if (items.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-sm text-gray-500 font-normal">Your basket is empty</p>
      </div>
    );
  }

  return (
    <div className="flex max-h-112.5 flex-col">
      <div className="custom-scrollbar flex-1 overflow-y-auto">
        {items.map((item) => (
          <div
            key={item.id}
            className="group/item group relative flex cursor-pointer gap-3 border-b border-gray-100 p-3 transition-colors duration-200 last:border-0 hover:bg-primary-50"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded border border-gray-100 bg-white">
              <FallbackImage
                src={item.image}
                alt={item.name}
                fill
                fallbackVariant="thumbnail"
                className="object-contain p-1"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={`/product/${item.slug}`}
                  className="truncate text-xs font-medium text-zinc-900 transition-colors group-hover/item:text-primary-400"
                >
                  {item.name}
                </Link>
                <button
                  onClick={() => removeItem(item.id)}
                  className="cursor-pointer rounded-full p-1 text-zinc-400 opacity-0 transition-all hover:bg-zinc-50 hover:text-red-500 group-hover/item:opacity-100"
                  aria-label="Remove item"
                >
                  <X size={14} />
                </button>
              </div>
              {item.variant_name && (
                <p className="mt-0.5 truncate text-[11px] font-medium uppercase tracking-wider text-gray-400">
                  Variant: <span className="text-gray-500">{item.variant_name}</span>
                </p>
              )}
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">Qty: {item.quantity}</span>
                <div className="text-right">
                  {item.line_discount_amount > 0 && (
                    <span className="block text-[10px] text-zinc-400 line-through">
                      £{formatPrice(item.line_subtotal)}
                    </span>
                  )}
                  <span className="text-xs font-medium text-zinc-900">
                    £{formatPrice(item.line_total)}
                  </span>
                </div>
              </div>
              {item.applied_discount && (
                <p className="mt-1 text-[10px] font-medium text-primary-500">
                  {item.applied_discount.discount_value}% bulk discount applied
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-t-primary-50 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wider text-gray-400">
            Total
          </span>
          <span className="text-base font-medium text-zinc-900">
            £{formatPrice(getTotalPrice())}
          </span>
        </div>
        {getDiscountAmount() > 0 && (
          <div className="mb-3 flex justify-between text-[11px] text-primary-500">
            <span>Bulk discount</span>
            <span>
              -£{formatPrice(getDiscountAmount())} from £{formatPrice(getSubtotalPrice())}
            </span>
          </div>
        )}
        <div className="flex gap-2">
          <Link
            href="/cart"
            className="flex-1 rounded border border-primary-200 bg-white px-4 py-2 text-center text-xs font-medium uppercase text-primary-400 transition-all hover:bg-primary-400 hover:text-white"
          >
            View Basket
          </Link>
          <button
            onClick={handleCheckout}
            className="flex-1 cursor-pointer rounded bg-primary-400 px-4 py-2 text-center text-xs font-medium uppercase text-white transition-all hover:opacity-90"
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
