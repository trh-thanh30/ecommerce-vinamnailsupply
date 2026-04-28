'use client';

import Image from 'next/image';
import Link from 'next/link';
import { formatPrice } from '@/lib/utils';
import { useCart } from '@/app/hooks/useCart';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function MiniCart() {
  const { items, getTotalPrice, removeItem, setSelectedItems } = useCart();
  const router = useRouter();

  const handleCheckout = () => {
    if (items.length > 0) {
      setSelectedItems(items.map((item) => item.id));
      // Small delay to ensure state is persisted before navigation
      setTimeout(() => {
        router.push('/checkout');
      }, 100);
    }
  };

  if (items.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500 text-sm">Your basket is empty</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-h-112.5">
      <div className="overflow-y-auto flex-1 custom-scrollbar">
        {items.map((item) => (
          <div
            key={item.id}
            className="group/item group flex gap-3 p-3 border-b border-gray-100 last:border-0 hover:bg-primary-50 cursor-pointer transition-colors relative  duration-200"
          >
            <div className="relative h-14 w-14 shrink-0 bg-white border border-gray-100 rounded overflow-hidden">
              <Image
                src={item.image || 'https://placehold.co/100x100?text=No+Image'}
                alt={item.name}
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex justify-between items-start gap-2">
                <Link
                  href={`/product/${item.slug}`}
                  className="text-xs font-medium text-zinc-900 group-hover/item:text-primary-400 transition-colors truncate "
                >
                  {item.name}
                </Link>
                <button
                  onClick={() => removeItem(item.id)}
                  className="p-1 rounded-full hover:bg-zinc-50 text-zinc-400 hover:text-red-500 transition-all cursor-pointer opacity-0 group-hover/item:opacity-100"
                  aria-label="Remove item"
                >
                  <X size={14} />
                </button>
              </div>
              {item.variant_name && (
                <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-gray-400 truncate">
                  Variant: <span className="text-gray-500">{item.variant_name}</span>
                </p>
              )}
              <div className="flex justify-between items-center mt-1">
                <span className="text-[11px] text-gray-400">Qty: {item.quantity}</span>
                <span className="text-xs font-semibold text-zinc-900">
                  £{formatPrice(item.price)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 bg-white border-t border-t-primary-50">
        <div className="flex justify-between items-center mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Total
          </span>
          <span className="text-base font-semibold text-zinc-900">
            £{formatPrice(getTotalPrice())}
          </span>
        </div>
        <div className="flex gap-2">
          <Link
            href="/cart"
            className="flex-1 bg-white border border-primary-200 text-primary-400 text-xs font-semibold uppercase py-2 px-4 rounded text-center hover:bg-primary-400 hover:text-white transition-all"
          >
            View Basket
          </Link>
          <button
            onClick={handleCheckout}
            className="flex-1 hover:opacity-90 text-white text-xs font-semibold uppercase py-2 px-4 rounded text-center bg-primary-400 transition-all cursor-pointer"
          >
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
