import { brandApi } from '@/app/api/brand.api';
import { buildBrandMetadata, buildSeoMetadata, titleFromSlug } from '@/app/seo';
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

  return <BrandView slug={slug} />;
}
