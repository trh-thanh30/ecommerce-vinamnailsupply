import JsonLd from '@/app/components/seo/JsonLd';
import { buildBreadcrumbJsonLd, buildSeoMetadata, titleFromSlug } from '@/app/seo';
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

export default async function Page({ params }: SubCategoryPageProps) {
  const { slug, subslug } = await params;
  const categoryTitle = titleFromSlug(slug);
  const subCategoryTitle = titleFromSlug(subslug);

  const breadcrumbData = buildBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Product Categories', url: '/product-category' },
    { name: categoryTitle, url: `/product-category/${slug}` },
    { name: subCategoryTitle, url: `/product-category/${slug}/${subslug}` },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbData} />
      <SubCategoryView />
    </>
  );
}
