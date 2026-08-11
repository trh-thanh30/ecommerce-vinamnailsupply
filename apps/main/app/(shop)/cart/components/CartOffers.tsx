'use client';

import FallbackImage from '@/app/components/ui/FallbackImage';
import { Plus } from 'lucide-react';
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
    <div className="bg-[#fff9f3] rounded-3xl p-6 md:p-8 border border-gray-400/50 shadow-sm">
      <div className="flex items-center justify-center gap-2 mb-6">
        <h3 className="text-base uppercase tracking-widest text-gray-900 font-medium">
          Exclusive Offers
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {OFFERS.map((product) => {
          const isAdded = items.some((item) => item.id === product.id);

          return (
            <div
              key={product.id}
              className="bg-white p-4 rounded-2xl flex items-center gap-5 border border-zinc-100 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="relative h-20 w-20 shrink-0 bg-zinc-50 rounded-xl overflow-hidden group-hover:scale-105 transition-transform duration-500">
                <FallbackImage
                  src={product.image}
                  alt={product.name}
                  fill
                  fallbackVariant="thumbnail"
                  className="object-contain p-2"
                />
              </div>
              <div className="flex-1">
                <h4 className="text-xs uppercase tracking-tight text-gray-900 font-medium line-clamp-2">
                  {product.name}
                </h4>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-lg font-medium text-zinc-900 leading-none">
                    £{product.price.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-zinc-400 line-through font-medium">
                    £{product.originalPrice.toFixed(2)}
                  </span>
                </div>
                <button
                  onClick={() => addItem(product)}
                  disabled={isAdded}
                  className="mt-3 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-widest text-primary-400 hover:text-primary-600 disabled:text-zinc-300 transition-all"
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
