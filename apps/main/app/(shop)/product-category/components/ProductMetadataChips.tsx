import { getUniqueProductMetadataItems } from '@/app/utils/product-metadata';
import { type Product } from '@repo/shared';
import Link from 'next/link';

type ProductMetadataChipsProps = {
  product: Pick<Product, 'brand_name' | 'category_name' | 'tags'>;
};

export default function ProductMetadataChips({ product }: ProductMetadataChipsProps) {
  const items = getUniqueProductMetadataItems(product);

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Product metadata">
      {items.map(({ label, kind, href }) => (
        <Link
          key={label.toLocaleLowerCase('en-GB')}
          href={href}
          aria-label={`View products for ${kind} ${label}`}
          className="inline-flex min-h-7 items-center border border-zinc-200 px-2.5 py-1 text-xs font-medium uppercase tracking-widest text-zinc-500 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-400 hover:bg-primary-50 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 focus-visible:ring-offset-2"
        >
          #{label}
        </Link>
      ))}
    </div>
  );
}
