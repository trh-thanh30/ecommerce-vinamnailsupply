'use client';

import Image from 'next/image';
import Link from 'next/link';
import { X, Minus, Plus } from 'lucide-react';
import { useCart } from '@/app/hooks/useCart';

export default function ShoppingCart() {
  const { items, removeItem, updateQuantity } = useCart();

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-gray-200 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            <th className="pb-3 pr-4" colSpan={3}>
              Product
            </th>
            <th className="pb-3 px-4 text-center">Price</th>
            <th className="pb-3 px-4 text-center">Quantity</th>
            <th className="pb-3 pl-4 text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {items.map((item, index) => (
            <tr key={`${item.id}-${index}`} className="group">
              {/* Remove Button */}
              <td className="py-6 pr-2 align-middle">
                <button
                  onClick={() => removeItem(item.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 transition-all"
                  title="Remove item"
                >
                  <X size={14} strokeWidth={3} />
                </button>
              </td>

              {/* Product Image */}
              <td className="py-6 px-2 w-24 align-middle">
                <div className="relative h-24 w-24 bg-white rounded-lg overflow-hidden border border-gray-100 group-hover:border-gray-200 transition-all">
                  <Image
                    src={item.image || 'https://placehold.co/400x400?text=No+Image'}
                    alt={item.name}
                    fill
                    className="object-contain p-2"
                  />
                </div>
              </td>

              {/* Product Name & Mobile Price */}
              <td className="py-6 px-4 align-middle">
                <Link
                  href={`/product/${item.id}`}
                  className="text-[11px] font-medium text-zinc-900 hover:text-pink-600 transition-colors leading-snug block line-clamp-1"
                >
                  {item.name}
                </Link>
                <p className="text-[9px] font-medium text-gray-400 uppercase mt-1 tracking-wider">
                  Category: <span className="text-zinc-500 font-bold">Beauty & Care</span>
                </p>
                {/* Mobile price info */}
                <div className="lg:hidden mt-3 text-[10px]">
                  <span className="text-gray-400 font-medium">{item.quantity} × </span>
                  <span className="font-bold text-zinc-900">£{(item.price || 0).toFixed(2)}</span>
                </div>
              </td>

              {/* Price (Desktop) */}
              <td className="py-6 px-4 text-center hidden lg:table-cell align-middle">
                <span className="font-bold text-zinc-900 text-xs">
                  £{(item.price || 0).toFixed(2)}
                </span>
              </td>

              {/* Quantity Controls */}
              <td className="py-6 px-4 align-middle">
                <div className="flex items-center justify-center">
                  <div className="flex items-center border border-gray-200 rounded-md overflow-hidden h-7">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-6 h-full flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-zinc-600 transition-colors"
                    >
                      <Minus size={8} strokeWidth={3} />
                    </button>
                    <span className="w-7 text-center font-bold text-zinc-900 text-[11px]">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-6 h-full flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-zinc-600 transition-colors"
                    >
                      <Plus size={8} strokeWidth={3} />
                    </button>
                  </div>
                </div>
              </td>

              {/* Subtotal */}
              <td className="py-6 pl-4 text-right align-middle">
                <span className="font-bold text-zinc-900 text-xs">
                  £{((item.price || 0) * item.quantity).toFixed(2)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
