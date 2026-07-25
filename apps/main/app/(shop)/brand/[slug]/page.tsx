import { brandApi } from '@/app/api/brand.api';
import JsonLd from '@/app/components/seo/JsonLd';
import {
  buildBrandJsonLd,
  buildBrandMetadata,
  buildBreadcrumbJsonLd,
  buildSeoMetadata,
  titleFromSlug,
} from '@/app/seo';
import { BrandView } from '@/app/views';
import type { Metadata } from 'next';

type BrandPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const brand = await brandApi.getBrandBySlug(slug);
    return buildBrandMetadata(brand);
  } catch {
    const title = titleFromSlug(slug);

    return buildSeoMetadata({
      title: `${title} Nail Products | Vietnam Nail Supply UK`,
      description: `Shop ${title} nail products, professional nail supplies, and salon essentials in the UK.`,
      alternates: {
        canonical: `/brand/${slug}`,
      },
    });
  }
}

export default async function Page({ params }: BrandPageProps) {
  const { slug } = await params;
  let structuredData: unknown = null;
  const brandTitle = titleFromSlug(slug);

  try {
    const brand = await brandApi.getBrandBySlug(slug);
    structuredData = [
      buildBrandJsonLd(brand),
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Brands', url: '/brands' },
        { name: brand.name, url: `/brand/${brand.slug}` },
      ]),
    ];
  } catch {
    structuredData = buildBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Brands', url: '/brands' },
      { name: brandTitle, url: `/brand/${slug}` },
    ]);
  }

  return (
    <>
      <JsonLd data={structuredData as Record<string, unknown>[]} />
      <BrandView slug={slug} />
    </>
  );
}
