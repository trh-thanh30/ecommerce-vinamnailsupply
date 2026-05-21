'use client';

import { type ProductQuantityDiscount } from '@repo/shared';
import { Check, Tag } from 'lucide-react';
import { useMemo } from 'react';

type ProductBulkDiscountProps = {
  discount?: ProductQuantityDiscount | null;
  quantity: number;
  setQuantity: (quantity: number) => void;
  availableQuantity: number;
};

export default function ProductBulkDiscount({
  discount,
  quantity,
  setQuantity,
  availableQuantity,
}: ProductBulkDiscountProps) {
  const options = useMemo(() => {
    const tiers = [...(discount?.tiers ?? [])].sort((a, b) => a.min_quantity - b.min_quantity);

    if (!tiers.length) {
      return [];
    }

    const hasBaseOption = tiers[0]?.min_quantity !== 1;

    return [
      ...(hasBaseOption
        ? [
            {
              min_quantity: 1,
              discount_value: 0,
              max_discount: null,
              isBaseOption: true,
            },
          ]
        : []),
      ...tiers.map((tier) => ({ ...tier, isBaseOption: false })),
    ];
  }, [discount?.tiers]);

  if (!discount || options.length === 0) {
    return null;
  }

  const activeOption =
    options.find((option) => option.min_quantity === quantity) ??
    options.find((option) => option.isBaseOption && quantity === option.min_quantity);

  return (
    <section className="rounded-lg border border-primary-100 bg-primary-50/35 p-4 shadow-sm shadow-primary-100/40">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-primary-500 shadow-sm ring-1 ring-primary-100">
            <Tag className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-medium tracking-[0.06em] text-zinc-900">Bulk Savings</h2>
            <p className="mt-0.5 text-xs font-normal text-zinc-500">{discount.name}</p>
          </div>
        </div>
        <span className="rounded-full border border-primary-100 bg-white/80 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-primary-500">
          {discount.code}
        </span>
      </div>

      <div className="grid gap-3">
        {options.map((option) => {
          const isActive = activeOption?.min_quantity === option.min_quantity;
          const isDisabled = availableQuantity < option.min_quantity;
          const hasDiscount = option.discount_value > 0;

          return (
            <button
              key={option.min_quantity}
              type="button"
              disabled={isDisabled}
              onClick={() => setQuantity(option.min_quantity)}
              className={`relative grid min-h-16 w-full grid-cols-[auto_1fr] items-center gap-3 overflow-visible rounded-md border py-3 pl-3.5 pr-20 text-left transition-all sm:pr-24 ${
                isActive
                  ? 'border-primary-300 bg-white shadow-sm shadow-primary-100/70'
                  : 'border-primary-100/80 bg-white/70 hover:border-primary-200 hover:bg-white'
              } ${isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  isActive
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-primary-200 bg-white text-transparent'
                }`}
              >
                <Check className="h-3 w-3" />
              </span>

              <span className="min-w-0">
                <span className="block text-sm font-medium tracking-[0.04em] text-zinc-900">
                  {option.isBaseOption
                    ? `Buy ${option.min_quantity}`
                    : `Buy exactly ${option.min_quantity}`}
                </span>
                <span className="mt-0.5 block text-xs font-normal text-zinc-500">
                  {hasDiscount
                    ? `${option.discount_value}% off at this quantity only`
                    : 'Standard price'}
                </span>
              </span>

              {hasDiscount ? (
                <span className="pointer-events-none absolute -right-2 -top-2 rotate-3 rounded-full bg-primary-400 px-2.5 py-1 text-[10px] font-bold uppercase leading-none tracking-[0.04em] text-white shadow-md shadow-primary-200 ring-2 ring-white">
                  Save {option.discount_value}%!
                </span>
              ) : (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white px-2.5 py-1 text-[10px] font-medium tracking-[0.04em] text-zinc-400 ring-1 ring-primary-100">
                  Base
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
