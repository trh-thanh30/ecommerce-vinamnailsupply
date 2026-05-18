import { buildSeoMetadata, titleFromSlug } from '@/app/seo';
import { CategoryView } from '@/app/views';
import type { Metadata } from 'next';

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const title = titleFromSlug(slug);

  return buildSeoMetadata({
    title: `${title} Nail Supplies | Vietnam Nail Supply UK`,
    description: `Shop ${title} nail supplies, professional nail products, tools, and salon essentials in the UK.`,
    alternates: {
      canonical: `/product-category/${slug}`,
    },
  });
}

export default async function Page({ params }: CategoryPageProps) {
  const { slug } = await params;

  return <CategoryView slug={slug} />;
}
