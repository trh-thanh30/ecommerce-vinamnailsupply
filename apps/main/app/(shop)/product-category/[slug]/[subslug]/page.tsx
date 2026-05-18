import { buildSeoMetadata, titleFromSlug } from '@/app/seo';
import { SubCategoryView } from '@/app/views';
import type { Metadata } from 'next';

type SubCategoryPageProps = {
  params: Promise<{ slug: string; subslug: string }>;
};

export async function generateMetadata({ params }: SubCategoryPageProps): Promise<Metadata> {
  const { slug, subslug } = await params;
  const categoryTitle = titleFromSlug(slug);
  const subCategoryTitle = titleFromSlug(subslug);

  return buildSeoMetadata({
    title: `${subCategoryTitle} | ${categoryTitle} Nail Supplies UK`,
    description: `Shop ${subCategoryTitle} from ${categoryTitle}: professional nail supplies, salon tools, and nail products in the UK.`,
    alternates: {
      canonical: `/product-category/${slug}/${subslug}`,
    },
  });
}

export default function Page() {
  return <SubCategoryView />;
}
