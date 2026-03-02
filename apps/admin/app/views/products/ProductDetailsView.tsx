'use client';

import { useDeleteProduct, useProduct } from '@/app/features/products/hooks/use-products';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { ChevronLeft, DollarSign, Edit, History, Info, Tag, Trash2, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProductStatsCards } from './components/ProductStatsCards';

interface ProductDetailsViewProps {
  id: string;
}

export function ProductDetailsView({ id }: ProductDetailsViewProps) {
  const router = useRouter();
  const { data: product, isLoading } = useProduct(id);
  const deleteProduct = useDeleteProduct();

  const handleDelete = () => {
    if (!product) return;
    deleteProduct.mutate(product.id, {
      onSuccess: () => {
        router.push('/products');
      },
    });
  };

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

  const statusClass =
    product.status === 'ACTIVE'
      ? 'bg-emerald-100 text-emerald-700'
      : product.status === 'DRAFT'
        ? 'bg-blue-100 text-blue-700'
        : 'bg-amber-100 text-amber-700';

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/products">
            <Button variant="outline" size="icon-sm" className="h-8 w-8">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-bold tracking-tight">{product.name}</h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusClass}`}
              >
                {product.status}
              </span>
            </div>
            <p className="text-muted-foreground font-mono text-sm leading-none mt-1">
              SKU: {product.sku ?? '—'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="text-destructive hover:bg-destructive/10 border-destructive px-3"
            disabled={deleteProduct.isPending}
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {deleteProduct.isPending ? 'Deleting...' : 'Delete'}
          </Button>
          <Link href={`/products/${product.id}`}>
            <Button className="px-6">
              <Edit className="h-4 w-4 mr-2" /> Edit Product
            </Button>
          </Link>
        </div>
      </div>

      <ProductStatsCards id={id} />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Info */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>Information</CardTitle>
                <CardDescription>Comprehensive details about the product.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {product.description && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Description
                  </h4>
                  <p className="text-sm leading-relaxed">{product.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-6 pt-2 border-t">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase">Barcode</p>
                  <p className="text-sm font-mono">{product.barcode ?? '—'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase">Category</p>
                  <p className="text-sm">{product.category?.name ?? '—'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <DollarSign className="h-5 w-5 text-emerald-500" />
              <div>
                <CardTitle>Pricing &amp; Inventory</CardTitle>
                <CardDescription>Financial and stock metrics.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-center">
                <div className="p-3 rounded-lg bg-muted/50 border">
                  <p className="text-xs font-medium text-muted-foreground uppercase">Base Price</p>
                  <p className="text-xl font-bold">${Number(product.base_price).toFixed(2)}</p>
                </div>
                {product.sale_price != null && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
                    <p className="text-xs font-medium text-emerald-700 uppercase">Sale Price</p>
                    <p className="text-xl font-bold text-emerald-700">
                      ${Number(product.sale_price).toFixed(2)}
                    </p>
                  </div>
                )}
                {product.cost_price != null && (
                  <div className="p-3 rounded-lg bg-muted/50 border">
                    <p className="text-xs font-medium text-muted-foreground uppercase">Cost</p>
                    <p className="text-xl font-bold font-mono">
                      ${Number(product.cost_price).toFixed(2)}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <History className="h-5 w-5 text-amber-500" />
              <div>
                <CardTitle>Activity Log</CardTitle>
                <CardDescription>Recent changes and updates.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm py-2">
                  <div className="flex flex-col">
                    <span className="font-medium">Product Created</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(product.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(product.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Media Gallery</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {product.thumbnail_url ? (
                <div className="relative aspect-square rounded-xl overflow-hidden border">
                  <Image
                    src={product.thumbnail_url}
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
              ) : (
                <div className="aspect-square rounded-xl bg-muted flex items-center justify-center text-muted-foreground text-sm">
                  No thumbnail
                </div>
              )}
              {product.images && product.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {product.images.map((img: string, i: number) => (
                    <div
                      key={i}
                      className="relative aspect-square rounded-lg overflow-hidden border hover:ring-2 ring-primary transition-all cursor-zoom-in"
                    >
                      <Image
                        src={img}
                        alt={`${product.name} ${i}`}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 50vw, 16vw"
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {product.tags && product.tags.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-2 pb-2">
                <Tag className="h-4 w-4" />
                <CardTitle className="text-base">Tags</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {product.tags.map((tag: string) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-muted border text-[10px] font-medium uppercase tracking-tight"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {product.short_desc && (
                  <div className="space-y-2 pt-2 border-t text-xs">
                    <p className="font-semibold uppercase text-muted-foreground">SEO Headline</p>
                    <p className="italic text-muted-foreground">&quot;{product.short_desc}&quot;</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {product.weight != null && (
            <Card>
              <CardHeader className="flex flex-row items-center gap-2 pb-2">
                <Truck className="h-4 w-4" />
                <CardTitle className="text-base">Shipping Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm font-medium">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground font-normal">Weight:</span>
                  <span>{product.weight} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-normal">Package Type:</span>
                  <span>Standard Box</span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
