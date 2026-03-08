import { Product } from '../schema/product';

export default function AdditionalInfo({ product }: { product: Product }) {
  const infoData = [
    { label: 'ADDITIONAL INFORMATION', isHeader: true },
    { label: 'SKU', value: product.id },
    { label: 'CATEGORY', value: product.category },
    { label: 'COLLECTION', value: product.collection },
  ];

  return (
    <section className="mt-12 border-t border-zinc-100 pt-8">
      <div className="max-w-4xl">
        <div className="grid grid-cols-1 divide-y divide-zinc-50 border border-zinc-50 font-bold">
          {infoData.map((item, idx) => (
            <div
              key={idx}
              className={`flex items-center px-4 py-3 ${item.isHeader ? 'bg-zinc-50/50' : 'bg-white'}`}
            >
              <div
                className={`text-[10px] font-black uppercase tracking-widest ${item.isHeader ? 'text-zinc-900' : 'text-zinc-400 w-48'}`}
              >
                {item.label}
              </div>
              {!item.isHeader && (
                <div className="text-[10px] font-black text-zinc-900 uppercase tracking-widest">
                  {item.value}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
