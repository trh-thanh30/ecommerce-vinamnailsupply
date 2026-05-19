'use client';

import { useCart } from '@/app/hooks/useCart';
import { cn, formatPrice } from '@/lib/utils';
import { Checkbox } from '@repo/ui/checkbox';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { Minus, Plus, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function ShoppingCart() {
  const { items, removeItem, updateQuantity, selectedItemIds, toggleSelectItem, setSelectedItems } =
    useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Filter selectedItemIds to only include items currently in the cart
  const validSelectedItemIds = (selectedItemIds || []).filter((id) =>
    items.some((item) => item.id === id),
  );

  const isAllSelected =
    items.length > 0 && (selectedItemIds === null || validSelectedItemIds.length === items.length);

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    const isChecked = checked === true;
    if (isChecked) {
      setSelectedItems(items.map((item) => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  return (
    <div className="bg-white p-4 md:p-6 lg:p-8 border border-gray-50 shadow-xs h-full flex flex-col overflow-hidden">
      <div className="overflow-x-hidden overflow-y-auto flex-1 custom-scrollbar pr-2 md:pr-4">
        {/* Desktop Header */}
        <div className="hidden lg:flex items-center pb-4 border-b border-primary-50 text-sm font-semibold uppercase tracking-widest text-primary-400 sticky top-0 bg-white z-20 mb-6 px-4">
          <div className="flex items-center gap-3 flex-1 min-w-75">
            <Checkbox
              checked={isAllSelected}
              className="border-primary-400 bg-white data-[state=checked]:bg-primary-400 data-[state=checked]:text-primary-50"
              onCheckedChange={handleSelectAll}
              aria-label="Select all products"
            />
            <span className="cursor-pointer" onClick={() => handleSelectAll(!isAllSelected)}>
              Product
            </span>
          </div>
          <div className="w-24 text-center">Price</div>
          <div className="w-32 text-center">Quantity</div>
          <div className="w-24 text-center">Total</div>
          <div className="w-8"></div>
        </div>

        {/* Mobile Select All */}
        <div className="lg:hidden flex items-center gap-3 pb-4 mb-4 border-b border-primary-50 px-2">
          <Checkbox
            checked={isAllSelected}
            className="border-primary-400 bg-white data-[state=checked]:bg-primary-400 data-[state=checked]:text-primary-50"
            onCheckedChange={handleSelectAll}
            aria-label="Select all products"
          />
          <span
            className="text-xs font-semibold uppercase tracking-widest text-primary-400 cursor-pointer"
            onClick={() => handleSelectAll(!isAllSelected)}
          >
            Select All ({items.length})
          </span>
        </div>

        {/* Product List */}
        <div className="flex flex-col gap-3">
          {items.map((item, index) => {
            const isSelected = (selectedItemIds || []).includes(item.id);
            const maxQuantity = item.available_quantity;
            const canIncrease = maxQuantity === undefined || item.quantity < maxQuantity;
            return (
              <div
                key={`${item.id}-${index}`}
                className={cn(
                  'flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-0 border p-4 rounded-md hover:cursor-pointer transition-all group shadow-[0_2px_8px_-4px_rgba(0,0,0,0.05)]',
                  isSelected
                    ? 'bg-primary-50/50 border-primary-200'
                    : 'bg-white border-gray-50 hover:border-primary-400',
                )}
                onClick={() => toggleSelectItem(item.id)}
              >
                {/* Product Info (Desktop & Mobile) */}
                <div className="flex w-full min-w-0 flex-col items-center gap-3 lg:flex-1 lg:flex-row lg:items-center lg:gap-4 relative">
                  <div className="absolute left-0 top-0 z-10 flex shrink-0 items-center lg:static">
                    <Checkbox
                      checked={selectedItemIds === null || validSelectedItemIds.includes(item.id)}
                      onCheckedChange={() => toggleSelectItem(item.id)}
                      className="border-primary-400 bg-white data-[state=checked]:bg-primary-400 data-[state=checked]:text-primary-50"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${item.name}`}
                    />
                  </div>
                  <div className="relative h-20 w-20 shrink-0 bg-white border border-gray-50 p-1 md:h-28 md:w-28">
                    <Image
                      src={item.image || 'https://placehold.co/400x400?text=No+Image'}
                      alt={item.name}
                      fill
                      className="object-contain p-2"
                    />
                  </div>

                  <div className="w-full min-w-0 px-6 text-left lg:flex-1 lg:px-0 lg:pr-4">
                    <TooltipProvider delayDuration={200}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="block truncate text-sm font-semibold uppercase leading-tight text-gray-900 transition-colors hover:text-primary-400"
                          >
                            {item.name}
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent
                          side="top"
                          align="start"
                          className="max-w-80 text-pretty leading-5"
                        >
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className="mt-1.5 truncate text-xs font-medium uppercase tracking-wider text-gray-400">
                      Category: <span className="text-gray-500">Beauty & Care</span>
                    </p>
                    {item.variant_name && (
                      <p className="mt-1 truncate text-xs font-medium uppercase tracking-wider text-gray-400">
                        Variant: <span className="text-gray-500">{item.variant_name}</span>
                      </p>
                    )}

                    {/* Mobile Price */}
                    <div className="lg:hidden mt-2 text-xs text-gray-500 font-semibold">
                      Price:{' '}
                      <span className="text-gray-900 font-semibold">
                        £{formatPrice(item.price)}
                      </span>
                    </div>
                  </div>

                  {/* Mobile Remove Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.id);
                    }}
                    className="lg:hidden absolute top-0 right-0 p-1 text-zinc-300 hover:text-red-500 transition-colors"
                  >
                    <X size={18} strokeWidth={2.5} />
                  </button>
                </div>

                {/* Desktop Price */}
                <div className="hidden lg:flex w-24 justify-center">
                  <span className="font-semibold text-gray-900 text-sm tracking-tight">
                    £{formatPrice(item.price)}
                  </span>
                </div>

                <div className="hidden lg:flex w-32 justify-center">
                  <div
                    className="flex items-center border border-zinc-200 h-8 bg-white"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-r border-zinc-100"
                    >
                      <Minus size={10} strokeWidth={3} />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxQuantity}
                      value={item.quantity}
                      onChange={(e) => updateQuantity(item.id, Number(e.target.value) || 1)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Quantity for ${item.name}`}
                      className="w-10 h-full text-center font-semibold text-zinc-900 text-xs bg-transparent outline-none border-none focus:ring-0 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={!canIncrease}
                      className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-l border-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={!canIncrease ? 'Stock limit reached' : 'Increase quantity'}
                    >
                      <Plus size={10} strokeWidth={3} />
                    </button>
                  </div>
                </div>

                <div className="lg:hidden flex items-center justify-between w-full pt-3 border-t border-zinc-50">
                  <div
                    className="flex items-center border border-zinc-200 h-8 bg-white"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-r border-zinc-100"
                    >
                      <Minus size={10} strokeWidth={3} />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxQuantity}
                      value={item.quantity}
                      onChange={(e) => updateQuantity(item.id, Number(e.target.value) || 1)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Quantity for ${item.name}`}
                      className="w-10 h-full text-center font-semibold text-zinc-900 text-xs bg-transparent outline-none border-none focus:ring-0 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={!canIncrease}
                      className="w-8 h-full flex items-center justify-center hover:bg-zinc-50 text-zinc-400 transition-colors border-l border-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed"
                      title={!canIncrease ? 'Stock limit reached' : 'Increase quantity'}
                    >
                      <Plus size={10} strokeWidth={3} />
                    </button>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-zinc-400 uppercase font-semibold tracking-widest mb-0.5">
                      Subtotal
                    </div>
                    <div className="font-semibold text-gray-900 text-sm">
                      £{((item.price || 0) * item.quantity).toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Desktop Subtotal & Remove */}
                <div className="hidden lg:flex items-center justify-center w-24">
                  <span className="font-semibold text-gray-900 text-sm tracking-tight">
                    £{((item.price || 0) * item.quantity).toFixed(2)}
                  </span>
                </div>

                <div className="hidden lg:flex items-center justify-end w-8">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.id);
                    }}
                    className="text-zinc-400 hover:text-red-500 transition-colors"
                    title="Remove item"
                  >
                    <X size={16} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
