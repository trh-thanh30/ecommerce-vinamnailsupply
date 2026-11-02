'use client';
import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  setQuantity: (q: number) => void;
  size?: 'sm' | 'md';
  maxQuantity?: number;
}

export default function QuantitySelector({
  quantity,
  setQuantity,
  maxQuantity,
}: QuantitySelectorProps) {
  const max = maxQuantity === undefined ? Number.POSITIVE_INFINITY : Math.max(0, maxQuantity);
  const clampQuantity = (value: number) => Math.min(max, Math.max(1, value));
  const isOutOfStock = max <= 0;
  const canDecrease = quantity > 1 && !isOutOfStock;
  const canIncrease = quantity < max && !isOutOfStock;

  return (
    <div className="w-full flex items-center border border-primary-100 bg-white overflow-hidden shadow-sm shadow-primary-50 h-full min-h-11 ">
      <button
        type="button"
        onClick={() => setQuantity(clampQuantity(quantity - 1))}
        disabled={!canDecrease}
        className="w-14 h-full hover:bg-zinc-50 border-r border-zinc-100 transition-colors flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Decrease quantity"
      >
        <Minus size={18} className="text-zinc-500" />
      </button>
      <input
        type="number"
        value={quantity}
        min={1}
        max={Number.isFinite(max) ? max : undefined}
        disabled={isOutOfStock}
        onChange={(e) => setQuantity(clampQuantity(parseInt(e.target.value, 10) || 1))}
        className="flex-1 min-w-0 h-full text-center font-medium text-base bg-transparent outline-none m-0 p-0 text-zinc-900 border-none focus:ring-0 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => setQuantity(clampQuantity(quantity + 1))}
        disabled={!canIncrease}
        className="w-14 h-full hover:bg-zinc-50 border-l border-zinc-100 transition-colors flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Increase quantity"
      >
        <Plus size={18} className="text-zinc-500" />
      </button>
    </div>
  );
}
