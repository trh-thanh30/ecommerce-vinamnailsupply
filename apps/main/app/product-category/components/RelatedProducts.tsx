'use client';
import { RELATED_PRODUCTS } from '../schema/product';
import AddToBasketButton from '../../components/products/AddToBasketButton';
import Image from 'next/image';

export default function RelatedProducts() {
  return (
    <div className="mt-20 py-12 border-t border-zinc-100">
      <h2 className="text-xl font-black uppercase tracking-widest text-zinc-900 mb-8">
        Related Products
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {RELATED_PRODUCTS.map((product) => (
          <div
            key={product.id}
            className="group bg-white rounded-xl border border-zinc-100 overflow-hidden hover:shadow-xl transition-all duration-500 flex flex-col h-full relative p-3 text-center"
          >
            <div className="relative aspect-square rounded-lg overflow-hidden bg-zinc-50 mb-4">
              <Image
                src={product.img}
                alt={product.name}
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-700"
              />
            </div>
            <h3 className="text-[10px] font-black text-zinc-800 uppercase line-clamp-2 min-h-[30px] mb-2 tracking-tight">
              {product.name}
            </h3>
            <span className="text-sm font-black text-pink-600 mb-4">
              £{product.price.toFixed(2)}
            </span>
            <div className="mt-auto">
              <AddToBasketButton
                variant="outline"
                className="w-full h-10 text-[8px] rounded-lg"
                product={{
                  id: product.id,
                  name: product.name,
                  price: product.price,
                  image: product.img,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
