'use client';
import React, { useEffect, useState } from 'react';
import { useWishlist } from '@/app/hooks/useWishlist';
import { Trash2, Heart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import AddToBasketButton from '@/app/components/products/AddToBasketButton';

export default function WishlistPage() {
  const { items, removeItem } = useWishlist();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">My Wishlist</h1>
        <p className="text-sm text-zinc-500">Items you&apos;ve saved for later</p>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((product) => (
            <div
              key={product.id}
              className="group bg-white border border-zinc-100 overflow-hidden hover:border-zinc-300 transition-all duration-300 flex flex-col relative"
            >
              {/* Remove Button */}
              <button
                onClick={() => removeItem(product.id)}
                className="absolute top-2 right-2 z-10 p-2 bg-white/80 backdrop-blur-sm text-zinc-400 hover:text-red-500 hover:bg-white transition-all rounded-full shadow-sm opacity-0 group-hover:opacity-100"
              >
                <Trash2 size={16} />
              </button>

              <Link
                href={`/product/${product.id}`}
                className="block aspect-square relative bg-zinc-50 overflow-hidden"
              >
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </Link>

              <div className="p-4 flex flex-col grow text-left">
                <Link
                  href={`/product/${product.id}`}
                  className="hover:text-pink-600 transition-colors"
                >
                  <h3 className="text-[11px] font-black text-zinc-900 uppercase tracking-tight leading-tight line-clamp-2 min-h-[32px] mb-4">
                    {product.name}
                  </h3>
                </Link>

                <div className="mt-auto pt-4 border-t border-zinc-50 space-y-4">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-base font-black text-zinc-900">
                      £{product.price.toFixed(2)}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                      inc VAT
                    </span>
                  </div>

                  <AddToBasketButton
                    product={product}
                    variant="outline"
                    className="w-full h-10 text-[10px] font-black"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-zinc-100 rounded-3xl p-20 flex flex-col items-center text-center animate-in fade-in zoom-in duration-500">
          <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mb-6">
            <Heart size={40} className="text-pink-200 fill-pink-100" />
          </div>
          <h3 className="text-xl font-bold text-zinc-900 mb-2">Your wishlist is empty</h3>
          <p className="text-zinc-500 max-w-xs mb-8">
            Save items you like to keep track of them and buy them later!
          </p>
          <Link
            href="/"
            className="px-8 py-3 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-black transition-all shadow-lg shadow-zinc-200"
          >
            Explore Products
          </Link>
        </div>
      )}
    </div>
  );
}
