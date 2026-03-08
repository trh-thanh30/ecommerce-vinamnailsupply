import { ProductDetailsView } from '@/app/views/products/ProductDetailsView';

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return <ProductDetailsView slug={slug} />;
}
