import JsonLd from '@/app/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildSeoMetadata } from '@/app/seo';
import SearchView from '@/app/views/search/SearchView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Search Results',
  description: 'Search professional nail supplies, gel polish, nail tools, and salon products.',
  alternates: {
    canonical: '/search',
  },
  robots: {
    index: false,
    follow: true,
  },
});

export default function SearchPage() {
  const breadcrumbData = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Search', url: '/search' },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbData} />
      <SearchView />
    </>
  );
}
