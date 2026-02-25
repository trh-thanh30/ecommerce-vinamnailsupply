'use client';

import { productSchema, type ProductFormValues } from '@/app/schema/product.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ChevronLeft, Upload, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useForm } from 'react-hook-form';

interface ProductFormViewProps {
  initialData?: Partial<ProductFormValues>;
  mode?: 'create' | 'edit';
}

export function ProductFormView({ initialData, mode = 'create' }: ProductFormViewProps) {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: initialData?.name || '',
      category_id: initialData?.category_id || '',
      base_price: initialData?.base_price || 0,
      status: initialData?.status || 'ACTIVE',
      is_featured: initialData?.is_featured || false,
      ...initialData,
    },
  });

  const onSubmit = (data: ProductFormValues) => {
    console.log('Form data:', data);
  };

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-6 max-w-6xl mx-auto pb-10 bg-white p-4 rounded-md"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/products">
            <Button variant="outline" size="icon-sm" className="h-8 w-8">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-3xl font-bold tracking-tight">
            {mode === 'create' ? 'Add Product' : 'Edit Product'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" type="button">
            Discard
          </Button>
          <Button variant={'ghost'} type="submit" className="cursor-pointer">
            Save Product
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Left Column: Main Information */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>General Information</CardTitle>
              <CardDescription>Enter the basic product details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" data-invalid={!!form.formState.errors.name || undefined}>
                  Product Name *
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Classic Leather Jacket"
                  aria-invalid={!!form.formState.errors.name}
                  {...form.register('name')}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input id="sku" placeholder="JKT-001" {...form.register('sku')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="barcode">Barcode (GTIN/EAN/UPC)</Label>
                  <Input id="barcode" placeholder="123456789" {...form.register('barcode')} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="short_desc">Short Description</Label>
                <textarea
                  id="short_desc"
                  className="flex min-h-15 w-full rounded-sm border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                  placeholder="A brief summary of the product..."
                  {...form.register('short_desc')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Full Description</Label>
                <textarea
                  id="description"
                  className="flex min-h-30 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                  placeholder="Describe your product in detail..."
                  {...form.register('description')}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
              <CardDescription>Manage your product&apos;s pricing and costs.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="base_price"
                  data-invalid={!!form.formState.errors.base_price || undefined}
                >
                  Base Price *
                </Label>
                <div className="relative">
                  <span
                    className="absolute left-3 top-2.5 text-sm"
                    style={{
                      color: form.formState.errors.base_price ? 'rgb(239 68 68)' : undefined,
                    }}
                  >
                    $
                  </span>
                  <Input
                    id="base_price"
                    type="number"
                    className="pl-7"
                    aria-invalid={!!form.formState.errors.base_price}
                    {...form.register('base_price', { valueAsNumber: true })}
                  />
                </div>
                {form.formState.errors.base_price && (
                  <p className="text-xs text-red-500">{form.formState.errors.base_price.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="sale_price">Sale Price</Label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">$</span>
                  <Input
                    id="sale_price"
                    type="number"
                    className="pl-7"
                    {...form.register('sale_price', { valueAsNumber: true })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cost_price">Cost Price</Label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-muted-foreground text-sm">$</span>
                  <Input
                    id="cost_price"
                    type="number"
                    className="pl-7"
                    {...form.register('cost_price', { valueAsNumber: true })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Media</CardTitle>
              <CardDescription>Upload images for your product.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-4">
                <div className="aspect-square border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 transition-colors">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">Upload</span>
                </div>
                {/* Mock images */}
                {initialData?.images?.map((url, i) => (
                  <div key={i} className="aspect-square rounded-lg bg-muted relative group">
                    <Image
                      src={url}
                      alt={`Product ${i}`}
                      fill
                      className="object-cover rounded-lg"
                      sizes="(max-width: 768px) 25vw, 10vw"
                    />
                    <button className="absolute top-1 right-1 p-1 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Sidebar Options */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status & Visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  className="flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all appearance-none"
                  {...form.register('status')}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="DRAFT">Draft</option>
                </select>
              </div>

              <div className="flex items-center justify-between space-x-2 pt-2">
                <Label htmlFor="is_featured" className="cursor-pointer">
                  Featured Product
                </Label>
                <input
                  type="checkbox"
                  id="is_featured"
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  {...form.register('is_featured')}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label
                  htmlFor="category_id"
                  data-invalid={!!form.formState.errors.category_id || undefined}
                >
                  Category *
                </Label>
                <select
                  id="category_id"
                  className="flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                  aria-invalid={!!form.formState.errors.category_id}
                  style={
                    form.formState.errors.category_id
                      ? { borderColor: 'rgb(239 68 68)' }
                      : undefined
                  }
                  {...form.register('category_id')}
                >
                  <option value="">Select Category</option>
                  <option value="1">Menswear</option>
                  <option value="2">Footwear</option>
                  <option value="3">Accessories</option>
                </select>
                {form.formState.errors.category_id && (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.category_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags</Label>
                <Input id="tags" placeholder="e.g. summer, classic, limited" />
                <p className="text-[10px] text-muted-foreground">Separate tags with commas</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Shipping</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register('weight', { valueAsNumber: true })}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
