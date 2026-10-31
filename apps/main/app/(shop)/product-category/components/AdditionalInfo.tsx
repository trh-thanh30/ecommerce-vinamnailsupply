'use client';

import { type Product } from '@repo/shared';
import { useProductMetricsSettings } from '@/app/providers/StorefrontSettingsProvider';

export default function AdditionalInfo({ product }: { product: Product }) {
  const { show_product_views, show_products_sold } = useProductMetricsSettings();
  const tags = product.tags
    ?.map((tag) => tag.name)
    .filter(Boolean)
    .join(', ');

  const formatCount = (value?: number) => (value ?? 0).toLocaleString();

  const infoData = [
    { label: 'SKU', value: product.sku || product.id.slice(-8) },
    { label: 'CATEGORY', value: product.category_name, hiddenOnMobile: true },
    { label: 'BRAND', value: product.brand_name || 'Professional' },
    { label: 'TAGS', value: tags || 'N/A' },
    ...(show_product_views ? [{ label: 'VIEWS', value: formatCount(product.view_count) }] : []),
    ...(show_products_sold && product.sold_count > 0
      ? [{ label: 'SOLD', value: formatCount(product.sold_count) }]
      : []),
  ];

  return (
    <section className="space-y-16">
      {/* Table Section */}
      <div className="max-w-4xl">
        <h3 className="text-[16px] md:text-[18px] font-medium uppercase tracking-[0.2em] text-primary-500 mb-8">
          ADDITIONAL INFORMATION
        </h3>

        <div className="grid grid-cols-1 divide-y divide-zinc-100 border border-zinc-100">
          {infoData.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-col sm:flex-row sm:items-center px-5 py-4 bg-white ${item.hiddenOnMobile ? 'hidden md:flex' : 'flex'}`}
            >
              <div className="text-[11px] font-medium uppercase tracking-widest text-zinc-400 w-full sm:w-48 shrink-0 mb-1 sm:mb-0">
                {item.label}
              </div>
              <div className="text-[13px] font-normal text-zinc-900 tracking-wide uppercase wrap-break-word">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Directions Section - Hidden if no usage steps in product */}
      {/* Note: Usage steps are currently not in the shared Product model */}
    </section>
  );
}
