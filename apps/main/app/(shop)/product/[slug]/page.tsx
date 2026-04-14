import { ProductDetailView } from '@/app/views';
import { productApi } from '@/app/api/product.api';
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
        product.description?.substring(0, 160) || `Buy ${product.name} at Hollywood Nails Supply`,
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
    };
  }
}

export default function ProductDetailPage() {
  return <ProductDetailView />;
}
