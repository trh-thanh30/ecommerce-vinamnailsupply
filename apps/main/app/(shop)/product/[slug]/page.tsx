import { ProductDetailView } from '@/app/views';
import { productApi } from '@/app/api/product.api';
import JsonLd from '@/app/components/seo/JsonLd';
import { ApiError, type Product } from '@repo/shared';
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
import { notFound } from 'next/navigation';
import { cache } from 'react';

type Props = {
  params: Promise<{ slug: string }>;
};

const getProductBySlug = cache((slug: string) =>
  productApi.getProductBySlug(slug, { includeDiscount: true }),
);

function isProductNotFound(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 404;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  try {
    const product = await getProductBySlug(slug);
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
    if (isProductNotFound(error)) {
      return {
        title: 'Product Not Found',
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    console.error('Error generating metadata:', error);
    return {
      title: SITE_NAME,
      keywords: SEO_KEYWORDS,
      robots: {
        index: false,
        follow: false,
      },
    };
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  let structuredData = null;
  let initialProduct: Product | undefined;

  try {
    const product = await getProductBySlug(slug);
    initialProduct = product;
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
  } catch (error) {
    if (isProductNotFound(error)) {
      notFound();
    }

    console.error('Error loading product server data:', error);
    structuredData = null;
  }

  return (
    <>
      {structuredData ? <JsonLd data={structuredData} /> : null}
      <ProductDetailView initialProduct={initialProduct} />
    </>
  );
}
