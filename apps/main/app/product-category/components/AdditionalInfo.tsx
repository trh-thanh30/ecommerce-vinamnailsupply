import { Product } from '@/app/product-category/schema/product';

export default function AdditionalInfo({ product }: { product: Product }) {
  const infoData = [
    { label: 'SKU', value: product.id },
    { label: 'CATEGORY', value: product.category, hiddenOnMobile: true },
    { label: 'COLLECTION', value: product.collection },
  ];

  return (
    <section className="mt-12 border-t border-zinc-100 pt-10 space-y-16">
      {/* Table Section */}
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

      {/* Directions Section */}
      {product.usageSteps && product.usageSteps.length > 0 && (
        <div className="max-w-4xl">
          <h3 className="text-[16px] md:text-[18px] font-black uppercase tracking-[0.2em] text-zinc-900 mb-8">
            Direction
          </h3>
          <div className="bg-zinc-50 border border-zinc-100 p-8 md:p-10">
            <ul className="space-y-6">
              {product.usageSteps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex gap-6 text-[14px] md:text-[15px] text-zinc-700 items-start group"
                >
                  <span className="shrink-0 w-10 h-10 bg-white border-2 border-zinc-200 flex items-center justify-center font-black text-[14px] text-zinc-900 transition-all group-hover:border-emerald group-hover:text-emerald shadow-sm">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed font-medium pt-2 text-zinc-600 italic">
                    &quot;{step}&quot;
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
