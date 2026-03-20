'use client';
import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  setQuantity: (q: number) => void;
  size?: 'sm' | 'md';
}

export default function QuantitySelector({
  quantity,
  setQuantity,
  size = 'md',
}: QuantitySelectorProps) {
  const isSmall = size === 'sm';

  return (
    <div className="flex items-center border border-zinc-200 bg-white overflow-hidden shadow-sm h-full min-h-[36px]">
      <button
        onClick={() => setQuantity(Math.max(1, quantity - 1))}
        className={`${isSmall ? 'px-2' : 'px-4'} h-full hover:bg-zinc-50 border-r border-zinc-100 transition-colors flex items-center justify-center`}
        aria-label="Decrease quantity"
      >
        <Minus size={isSmall ? 12 : 16} className="text-zinc-500" />
      </button>
      <input
        type="number"
        value={quantity}
        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
        className={`${isSmall ? 'w-10 text-xs' : 'w-16 text-sm'} h-full text-center font-bold bg-transparent outline-none m-0 p-0`}
      />
      <button
        onClick={() => setQuantity(quantity + 1)}
        className={`${isSmall ? 'px-2' : 'px-4'} h-full hover:bg-zinc-50 border-l border-zinc-100 transition-colors flex items-center justify-center`}
        aria-label="Increase quantity"
      >
        <Plus size={isSmall ? 12 : 16} className="text-zinc-500" />
      </button>
    </div>
  );
}
