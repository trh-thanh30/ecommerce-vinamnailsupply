import { buildSeoMetadata } from '@/app/seo';
import SearchView from '@/app/views/search/SearchView';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Shop Professional Nail Products',
  description:
    'Shop professional nail gels, acrylics, tools, and accessories for nail technicians in the UK.',
  alternates: {
    canonical: '/shop',
  },
});

export default function ShopPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-medium uppercase tracking-widest text-zinc-900">
        Shop Professional Nail Products
      </h1>
      <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-600">
        Browse professional nail products, tools, and accessories for nail technicians with fast UK
        delivery.
      </p>
      <div className="my-8 flex flex-wrap gap-3">
        <Link
          href="/product-category"
          className="rounded-md bg-primary-500 px-5 py-3 text-sm font-medium uppercase tracking-widest text-white"
        >
          Browse Categories
        </Link>
        <Link
          href="/new-product"
          className="rounded-md border px-5 py-3 text-sm font-medium uppercase tracking-widest text-zinc-900"
        >
          New Products
        </Link>
      </div>
      <SearchView noneMarginTop={true} />
    </main>
  );
}
