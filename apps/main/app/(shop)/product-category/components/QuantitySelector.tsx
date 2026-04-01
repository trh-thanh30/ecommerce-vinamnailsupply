'use client';
import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  setQuantity: (q: number) => void;
  size?: 'sm' | 'md';
}

export default function QuantitySelector({ quantity, setQuantity }: QuantitySelectorProps) {
  return (
    <div className="flex items-center border border-zinc-200 bg-white overflow-hidden shadow-sm h-full min-h-[44px] w-36">
      <button
        type="button"
        onClick={() => setQuantity(Math.max(1, quantity - 1))}
        className="w-14 h-full hover:bg-zinc-50 border-r border-zinc-100 transition-colors flex items-center justify-center shrink-0"
        aria-label="Decrease quantity"
      >
        <Minus size={18} className="text-zinc-500" />
      </button>
      <input
        type="number"
        value={quantity}
        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
        className="flex-1 min-w-0 h-full text-center font-bold text-base bg-transparent outline-none m-0 p-0 text-zinc-900 border-none focus:ring-0 appearance-none [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => setQuantity(quantity + 1)}
        className="w-14 h-full hover:bg-zinc-50 border-l border-zinc-100 transition-colors flex items-center justify-center shrink-0"
        aria-label="Increase quantity"
      >
        <Plus size={18} className="text-zinc-500" />
      </button>
    </div>
  );
}
