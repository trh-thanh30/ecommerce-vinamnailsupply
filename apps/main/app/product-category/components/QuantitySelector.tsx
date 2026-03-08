'use client';
import { Minus, Plus } from 'lucide-react';

interface QuantitySelectorProps {
  quantity: number;
  setQuantity: (q: number) => void;
}

export default function QuantitySelector({ quantity, setQuantity }: QuantitySelectorProps) {
  return (
    <div className="flex items-center border border-zinc-200 h-12 rounded-lg bg-white overflow-hidden shadow-sm">
      <button
        onClick={() => setQuantity(Math.max(1, quantity - 1))}
        className="px-4 h-full hover:bg-zinc-50 border-r border-zinc-100 transition-colors"
        aria-label="Decrease quantity"
      >
        <Minus size={16} className="text-zinc-500" />
      </button>
      <input
        type="number"
        value={quantity}
        onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
        className="w-16 text-center font-bold text-sm bg-transparent outline-none"
      />
      <button
        onClick={() => setQuantity(quantity + 1)}
        className="px-4 h-full hover:bg-zinc-50 border-l border-zinc-100 transition-colors"
        aria-label="Increase quantity"
      >
        <Plus size={16} className="text-zinc-500" />
      </button>
    </div>
  );
}
