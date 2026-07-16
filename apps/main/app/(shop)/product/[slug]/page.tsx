import { ProductDetailView } from '@/app/views';
import { productApi } from '@/app/api/product.api';
import JsonLd from '@/app/components/seo/JsonLd';
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildProductJsonLd,
  cleanSeoText,
  SEO_KEYWORDS,
  SITE_LOGO_URL,
  SITE_NAME,
} from '@/app/seo';
import { Metadata } from 'next';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  try {
    const product = await productApi.getProductBySlug(slug);
    const description =
      cleanSeoText(product.description || product.short_desc) ||
      `Buy ${product.name} at ${SITE_NAME}`;
    const image = product.images?.[0] ? absoluteUrl(product.images[0]) : SITE_LOGO_URL;

    return {
      title: `${product.name} | ${SITE_NAME}`,
      description,
      keywords: [product.name, product.sku, product.category_name, ...SEO_KEYWORDS].filter(
        Boolean,
      ) as string[],
      alternates: {
        canonical: `/product/${product.slug}`,
      },
      openGraph: {
        title: product.name,
        description,
        url: absoluteUrl(`/product/${product.slug}`),
        siteName: SITE_NAME,
        images: [image],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: product.name,
        description,
        images: [image],
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Product Not Found',
      keywords: SEO_KEYWORDS,
    };
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  let structuredData = null;

  try {
    const product = await productApi.getProductBySlug(slug);
    const categoryUrl = product.category?.slug
      ? `/product-category/${product.category.slug}`
      : '/product-category';

    structuredData = [
      buildProductJsonLd(product),
      buildBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: product.category_name || 'Nail Supplies', url: categoryUrl },
        { name: product.name, url: `/product/${product.slug}` },
      ]),
    ];
  } catch {
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <ProductDetailView />
    </>
  );
}
