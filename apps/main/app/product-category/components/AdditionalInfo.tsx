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
        <h3 className="text-[16px] md:text-[18px] font-black uppercase tracking-[0.2em] text-zinc-900 mb-8">
          ADDITIONAL INFORMATION
        </h3>

        <div className="grid grid-cols-1 divide-y divide-zinc-100 border border-zinc-100">
          {infoData.map((item, idx) => (
            <div
              key={idx}
              className={`items-center px-5 py-4 bg-white ${item.hiddenOnMobile ? 'hidden md:flex' : 'flex'}`}
            >
              <div className="text-[11px] font-black uppercase tracking-widest text-zinc-400 w-48 shrink-0">
                {item.label}
              </div>
              <div className="text-[13px] font-bold text-zinc-900 tracking-wide uppercase">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
