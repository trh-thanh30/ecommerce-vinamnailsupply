import { getUniqueProductMetadataLabels } from '@/app/utils/product-metadata';
import { type Product } from '@repo/shared';

type ProductMetadataChipsProps = {
  product: Pick<Product, 'brand_name' | 'category_name' | 'tags'>;
};

export default function ProductMetadataChips({ product }: ProductMetadataChipsProps) {
  const labels = getUniqueProductMetadataLabels(product);

  if (labels.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Product metadata">
      {labels.map((label) => (
        <span
          key={label.toLocaleLowerCase('en-GB')}
          className="inline-flex min-h-7 items-center border border-zinc-200 px-2.5 py-1 text-xs font-medium uppercase tracking-widest text-zinc-500 transition-colors hover:border-primary-400 hover:text-primary-400"
        >
          #{label}
        </span>
      ))}
    </div>
  );
}
