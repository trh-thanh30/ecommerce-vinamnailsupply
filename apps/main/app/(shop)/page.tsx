import HomePage from '@/app/views/home/HomePage';
import { buildSeoMetadata } from '@/app/seo';
import { Metadata } from 'next';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Professional Nail Products & Tools',
  description:
    'Buy professional nail products in the UK: gels, acrylics, tools, and accessories for nail technicians with fast UK delivery.',
  alternates: {
    canonical: '/',
  },
});

export default function Page() {
  const storeSchema = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': 'https://vinamnailsupply.co.uk/#store',
    name: 'Vietnam Nail Supply UK',
    url: 'https://vinamnailsupply.co.uk',
    description:
      'Professional nail products, gels, acrylics, tools, and accessories for nail technicians in the UK.',
    areaServed: 'GB',
    priceRange: '££',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storeSchema) }}
      />

      <HomePage />
    </>
  );
}
