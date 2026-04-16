'use client';

import { useGetProductBySlug } from '@/app/features/products/hooks/use-products';
import { type ProductFormValues } from '@/app/schema/product.schema';
import { Button } from '@repo/ui/button';
import { Skeleton } from '@repo/ui/skeleton';
import Link from 'next/link';
import { ProductFormView } from './ProductFormView';

interface ProductDetailsViewProps {
  slug: string;
}

export function ProductDetailsView({ slug }: ProductDetailsViewProps) {
  const { data: product, isLoading } = useGetProductBySlug(slug);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto pb-10">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-72 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-muted-foreground space-y-4">
        <p className="text-lg font-medium">Product not found.</p>
        <Link href="/products">
          <Button variant="outline">Back to Products</Button>
        </Link>
      </div>
    );
  }

  // Map backend product data to form values
  const initialData: Partial<ProductFormValues> = {
    name: product.name,
    sku: product.sku || undefined,
    barcode: product.barcode || undefined,
    description: product.description || undefined,
    short_desc: product.short_desc || undefined,
    images: product.images || [],
    category_id: product.category_id,
    brand_id: product.brand_id || '',
    base_price: Number(product.base_price),
    sale_price: product.sale_price ? Number(product.sale_price) : undefined,
    wholesale_price: product.wholesale_price ? Number(product.wholesale_price) : undefined,
    cost_price: product.cost_price ? Number(product.cost_price) : undefined,
    weight: product.weight ? Number(product.weight) : undefined,
    status: product.status,
    is_featured: product.is_featured,
    tags: product.tags?.map((t) => t.name) || [],
    tag_items: product.tags?.map((t) => ({ value: t.name })) || [],
    variants: product.variants?.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku || '',
      barcode: v.barcode || '',
      price: Number(v.price),
      wholesale_price: v.wholesale_price ? Number(v.wholesale_price) : undefined,
      cost_price: Number(v.cost_price || 0),
      options: v.attributes
        ? Object.entries(v.attributes).map(([name, value]) => ({ name, value }))
        : [],
      image_url: v.image_url || '',
      is_active: v.is_active,
      quantity: v.quantity ?? 0,
      min_quantity: v.min_quantity ?? 0,
      is_tracking: v.is_tracking ?? false,
    })),
    quantity: product.inventory?.quantity ?? 0,
    min_quantity: product.inventory?.min_quantity ?? 0,
    is_tracking: product.inventory?.is_tracking ?? false,
  };

  return <ProductFormView productId={product?.id} initialData={initialData} mode="details" />;
}
