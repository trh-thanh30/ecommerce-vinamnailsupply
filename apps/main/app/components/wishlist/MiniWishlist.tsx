'use client';

import Image from 'next/image';
import Link from 'next/link';
import { formatPrice } from '@/lib/utils';
import { useWishlist } from '@/app/hooks/useWishlist';
import { X } from 'lucide-react';

export default function MiniWishlist() {
  const { items, removeItem } = useWishlist();

  if (items.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-gray-500 text-sm">Your wishlist is empty</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col max-h-112.5">
      <div className="overflow-y-auto flex-1 custom-scrollbar">
        {items.map((item) => (
          <div
            key={item.id}
            className="group/item group flex gap-3 p-3 border-b border-gray-100 last:border-0 hover:bg-primary-50 cursor-pointer transition-colors relative duration-200"
          >
            <div className="relative h-14 w-14 shrink-0 bg-white border border-gray-100 rounded overflow-hidden">
              <Image
                src={
                  item.variant?.image_url ||
                  item.product?.images?.[0] ||
                  'https://placehold.co/100x100?text=No+Image'
                }
                alt={item.product_name}
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <div className="flex justify-between items-start gap-2">
                <Link
                  href={`/product/${item.product?.slug || item.product_id}`}
                  className="text-xs font-medium text-zinc-900 group-hover/item:text-primary-400 transition-colors truncate"
                >
                  {item.product_name}
                </Link>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeItem(item.product_id, item.variant_id ?? undefined);
                  }}
                  className="p-1 rounded-full hover:bg-zinc-50 text-zinc-400 hover:text-red-500 transition-all cursor-pointer opacity-0 group-hover/item:opacity-100"
                  aria-label="Remove item"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex justify-between items-center mt-1">
                {item.variant_name && (
                  <span className="text-[11px] text-gray-400">{item.variant_name}</span>
                )}
                <span className="text-xs font-bold text-zinc-900 ml-auto">
                  £{formatPrice(item.price)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-3 bg-white border-t border-t-primary-50">
        <div className="flex gap-2">
          <Link
            href="/wishlist"
            className="flex-1 bg-white border border-primary-200 text-primary-400 text-xs font-bold uppercase py-2 px-4 rounded text-center hover:bg-primary-400 hover:text-white transition-all"
          >
            Go To Wishlist
          </Link>
        </div>
      </div>
    </div>
  );
}
