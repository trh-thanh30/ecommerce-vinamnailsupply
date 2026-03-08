'use client';

import Image from 'next/image';
import { Plus, Sparkles } from 'lucide-react';
import { useCart } from '@/app/hooks/useCart';

const OFFERS = [
  {
    id: 'offer-1',
    name: 'Luxury Cuticle Oil - 15ml',
    price: 8.5,
    originalPrice: 12.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
  },
  {
    id: 'offer-2',
    name: 'Professional Nail File Set',
    price: 4.99,
    originalPrice: 7.5,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
  },
];

export default function CartOffers() {
  const { addItem, items } = useCart();

  return (
    <div className="bg-pink-50/40 rounded-[2rem] p-6 border border-pink-100/50 shadow-sm">
      <div className="flex items-center justify-center gap-2 mb-4">
        <h3 className="text-lg uppercase tracking-tighter text-zinc-900 font-bold">
          Exclusive Offers
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {OFFERS.map((product) => {
          const isAdded = items.some((item) => item.id === product.id);

          return (
            <div
              key={product.id}
              className="bg-white p-4 rounded-3xl flex items-center gap-5 border border-white shadow-sm hover:shadow-md transition-all group"
            >
              <div className="relative h-20 w-20 flex-shrink-0 bg-zinc-50 rounded-2xl overflow-hidden group-hover:scale-105 transition-transform duration-500">
                <Image src={product.image} alt={product.name} fill className="object-contain p-2" />
              </div>
              <div className="flex-1">
                <h4 className="text-[11px] uppercase tracking-tight text-zinc-900 line-clamp-1">
                  {product.name}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-base font-black">£{product.price.toFixed(2)}</span>
                  <span className="text-[10px] text-zinc-300 line-through font-bold">
                    £{product.originalPrice.toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={() => addItem(product)}
                  disabled={isAdded}
                  className="mt-2 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.2em] text-pink-500 hover:text-pink-600 disabled:text-zinc-300 transition-all"
                >
                  {isAdded ? (
                    '✓ Added'
                  ) : (
                    <>
                      <Plus size={14} strokeWidth={3} />
                      Add & Save
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
