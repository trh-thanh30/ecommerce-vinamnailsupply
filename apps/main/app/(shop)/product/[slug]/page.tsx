import { ProductDetailView } from '@/app/views';
import { productApi } from '@/app/api/product.api';
import { SEO_KEYWORDS } from '@/app/seo';
import { Metadata } from 'next';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  try {
    const product = await productApi.getProductBySlug(slug);

    return {
      title: product.name,
      description:
        product.description?.substring(0, 160) || `Buy ${product.name} at Moonshie Gel & Polish`,
      keywords: [product.name, product.sku, product.category_name, ...SEO_KEYWORDS].filter(
        Boolean,
      ) as string[],
      openGraph: {
        title: product.name,
        description: product.description?.substring(0, 160),
        images: product.images?.[0] ? [product.images[0]] : [],
      },
      twitter: {
        card: 'summary_large_image',
        title: product.name,
        description: product.description?.substring(0, 160),
        images: product.images?.[0] ? [product.images[0]] : [],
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

export default function ProductDetailPage() {
  return <ProductDetailView />;
}
