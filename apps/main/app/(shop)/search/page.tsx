import { buildSeoMetadata } from '@/app/seo';
import SearchView from '@/app/views/search/SearchView';
import type { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Search Results',
  description: 'Search professional nail supplies, gel polish, nail tools, and salon products.',
  alternates: {
    canonical: '/search',
  },
});

export default function SearchPage() {
  return <SearchView />;
}
