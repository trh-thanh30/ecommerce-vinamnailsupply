'use client';

import { useCart } from '@/app/hooks/useCart';
import { cn, formatPrice } from '@/lib/utils';
import { Checkbox } from '@repo/ui/checkbox';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { useToast } from '@repo/shared';
import { Minus, Plus, Tag, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

type DiscountConfirmResult = boolean | { targetEligibleQuantity: number };

export default function ShoppingCart() {
  const pendingDiscountConfirmRef = useRef<((result: DiscountConfirmResult) => void) | null>(null);
  const discountSnapshotRef = useRef<Map<string, string | null>>(new Map());
  const hasHydratedDiscountSnapshotRef = useRef(false);
  const toast = useToast();
  const [discountConfirm, setDiscountConfirm] = useState<{
    open: boolean;
    itemName: string;
    nextQuantity: number;
    minQuantity: number;
    discountValue: number;
    nextTier?: {
      min_quantity: number;
      discount_value: number;
    } | null;
    canIncreaseToNextTier: boolean;
  } | null>(null);

  const { items, removeItem, updateQuantity, selectedItemIds, toggleSelectItem, setSelectedItems } =
    useCart({
      confirmDiscountQuantityChange: ({ item, nextQuantity, nextTier }) =>
        new Promise<DiscountConfirmResult>((resolve) => {
          const nextTierQuantityDelta = nextTier
            ? nextTier.min_quantity - (item.applied_discount?.eligible_quantity ?? item.quantity)
            : 0;
          const nextTierItemQuantity = item.quantity + nextTierQuantityDelta;

          pendingDiscountConfirmRef.current = resolve;
          setDiscountConfirm({
            open: true,
            itemName: item.name,
            nextQuantity,
            minQuantity: item.applied_discount?.min_quantity ?? 1,
            discountValue: item.applied_discount?.discount_value ?? 0,
            nextTier,
            canIncreaseToNextTier:
              Boolean(nextTier) &&
              nextTierItemQuantity > 0 &&
              (item.available_quantity === undefined ||
                nextTierItemQuantity <= item.available_quantity),
          });
        }),
    });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const nextSnapshot = new Map(
      items.map((item) => [
        item.id,
        item.applied_discount
          ? `${item.applied_discount.coupon_id}:${item.applied_discount.min_quantity}:${item.applied_discount.discount_value}`
          : null,
      ]),
    );

    if (!hasHydratedDiscountSnapshotRef.current) {
      discountSnapshotRef.current = nextSnapshot;
      hasHydratedDiscountSnapshotRef.current = true;
      return;
    }

    items.forEach((item) => {
      const previousDiscountKey = discountSnapshotRef.current.get(item.id) ?? null;
      const nextDiscount = item.applied_discount;
      const nextDiscountKey = nextSnapshot.get(item.id) ?? null;

      if (previousDiscountKey === nextDiscountKey) {
        return;
      }

      if (!previousDiscountKey && nextDiscount) {
        toast.success(`${nextDiscount.discount_value}% bulk discount applied`, {
          description: `${item.name} qualifies when you buy exactly ${nextDiscount.min_quantity}.`,
        });
      } else if (previousDiscountKey && !nextDiscount) {
        toast.error('Bulk discount removed', {
          description: `${item.name} no longer matches the required quantity.`,
        });
      }
    });

    discountSnapshotRef.current = nextSnapshot;
  }, [items, mounted, toast]);

  if (!mounted) return null;

  const closeDiscountConfirm = (result: DiscountConfirmResult) => {
    pendingDiscountConfirmRef.current?.(result);
    pendingDiscountConfirmRef.current = null;
    setDiscountConfirm(null);
  };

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
    <>
      <div className="bg-white p-4 md:p-6 lg:p-8 border border-gray-50 shadow-xs h-full flex flex-col overflow-hidden">
        <div className="overflow-x-hidden overflow-y-auto flex-1 custom-scrollbar pr-2 md:pr-4">
          {/* Desktop Header */}
          <div className="hidden lg:flex items-center pb-4 border-b border-primary-50 text-sm font-semibold uppercase tracking-widest text-primary-400 sticky top-0 bg-white z-10 mb-6 px-4">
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
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="block truncate text-sm font-semibold uppercase leading-tight text-gray-900 transition-colors hover:text-primary-400"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1.5 truncate text-xs font-medium uppercase tracking-wider text-gray-400">
                        Category: <span className="text-gray-500">Beauty & Care</span>
                      </p>
                      {item.variant_name && (
                        <p className="mt-1 truncate text-xs font-medium uppercase tracking-wider text-gray-400">
                          Variant: <span className="text-gray-500">{item.variant_name}</span>
                        </p>
                      )}
                      {item.applied_discount && (
                        <p className="mt-2 inline-flex w-fit rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-500">
                          {item.applied_discount.discount_value}% bulk discount applied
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
                        className="w-10 h-full text-center font-semibold text-zinc-900 text-xs bg-transparent outline-none border-none focus:ring-0 appearance-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                        className="w-10 h-full text-center font-semibold text-zinc-900 text-xs bg-transparent outline-none border-none focus:ring-0 appearance-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                        {item.line_discount_amount > 0 && (
                          <span className="mr-2 text-xs font-medium text-zinc-400 line-through">
                            £{item.line_subtotal.toFixed(2)}
                          </span>
                        )}
                        £{item.line_total.toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {/* Desktop Subtotal & Remove */}
                  <div className="hidden lg:flex items-center justify-center w-24">
                    <span className="font-semibold text-gray-900 text-sm tracking-tight">
                      {item.line_discount_amount > 0 && (
                        <span className="mr-2 text-xs font-medium text-zinc-400 line-through">
                          £{item.line_subtotal.toFixed(2)}
                        </span>
                      )}
                      £{item.line_total.toFixed(2)}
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
      <ConfirmDialog
        open={discountConfirm?.open ?? false}
        onOpenChange={(open) => {
          if (!open) closeDiscountConfirm(false);
        }}
        title="Bulk discount may change"
        contentClassName="border-primary-100 shadow-xl shadow-primary-100/40 duration-300 ease-out data-[state=open]:zoom-in-90 data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-top-2 data-[state=closed]:slide-out-to-top-1"
        titleClassName="text-primary-500 font-medium tracking-tight"
        cancelClassName="border-primary-100 text-primary-500 hover:bg-primary-50 hover:text-primary-600"
        confirmClassName="bg-primary-400 text-white hover:bg-primary-500"
        description={
          <span className="block space-y-4">
            <span className="flex items-start gap-3 rounded-lg border border-primary-100 bg-primary-50/60 p-3 text-left">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-primary-500 shadow-sm ring-1 ring-primary-100">
                <Tag className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-zinc-600">
                  Your current bulk saving may change.
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-zinc-500">
                  <strong className="font-medium text-zinc-900">{discountConfirm?.itemName}</strong>{' '}
                  qualifies for{' '}
                  <span className="font-medium text-primary-500">
                    {discountConfirm?.discountValue}% off
                  </span>{' '}
                  when you buy exactly {discountConfirm?.minQuantity}.
                </span>
              </span>
            </span>
            <span className="block text-sm leading-relaxed text-zinc-500">
              Changing to{' '}
              <span className="font-medium text-zinc-900">{discountConfirm?.nextQuantity}</span> may
              change or remove this discount.
            </span>
            {discountConfirm?.nextTier && discountConfirm.canIncreaseToNextTier && (
              <span className="block rounded-lg border border-primary-100 bg-white p-3 text-left text-sm text-zinc-600 shadow-sm">
                Buy exactly{' '}
                <span className="font-medium text-primary-500">
                  {discountConfirm.nextTier.min_quantity}
                </span>{' '}
                to unlock{' '}
                <span className="font-medium text-primary-500">
                  {discountConfirm.nextTier.discount_value}% off
                </span>
                .
              </span>
            )}
          </span>
        }
        cancelText="Keep discount"
        secondaryActionText={
          discountConfirm?.nextTier && discountConfirm.canIncreaseToNextTier
            ? `Increase to ${discountConfirm.nextTier.min_quantity}`
            : undefined
        }
        onSecondaryAction={() =>
          discountConfirm?.nextTier &&
          closeDiscountConfirm({
            targetEligibleQuantity: discountConfirm.nextTier.min_quantity,
          })
        }
        secondaryActionClassName="border-primary-200 bg-primary-50 text-primary-500 hover:bg-primary-100 hover:text-primary-600"
        confirmText="Change quantity"
        variant="default"
        onConfirm={() => closeDiscountConfirm(true)}
      />
    </>
  );
}
