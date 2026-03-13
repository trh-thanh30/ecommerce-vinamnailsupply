import { Product } from '../schema/product';

export default function AdditionalInfo({ product }: { product: Product }) {
  const infoData = [
    { label: 'SKU', value: product.id },
    { label: 'CATEGORY', value: product.category, hiddenOnMobile: true },
    { label: 'COLLECTION', value: product.collection },
  ];

  return (
    <section className="mt-12 border-t border-zinc-100 pt-10">
      <div className="max-w-4xl">
        <h3 className="text-[15px] font-black uppercase tracking-[0.2em] text-zinc-900 mb-8">
          ADDITIONAL INFORMATION
        </h3>

        <div className="grid grid-cols-1 divide-y divide-zinc-50 border border-zinc-50">
          {infoData.map((item, idx) => (
            <div
              key={idx}
              className={`items-center px-4 py-3 bg-white ${item.hiddenOnMobile ? 'hidden md:flex' : 'flex'}`}
            >
              <div className="text-[10px] font-black uppercase tracking-widest text-zinc-400 w-48">
                {item.label}
              </div>
              <div className="text-[10px]  text-zinc-900 uppercase tracking-widest">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
