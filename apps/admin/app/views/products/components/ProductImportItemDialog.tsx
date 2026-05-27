'use client';

import type {
  ProductImportDraftItem,
  ProductImportProductDraft,
  ProductImportVariantDraft,
} from '@/app/features/product-import/api/product-import.api';
import { attributesToText, splitLines, splitList, textToAttributes } from '@/app/utils/helper';
import {
  CheckboxField,
  NumberField,
  TextareaField,
  TextInput,
} from '@/app/views/products/components/ProductImportFields';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useEffect, useState } from 'react';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse rounded-md bg-muted" />,
});

export function ProductImportItemDialog({
  item,
  isOpen,
  isSaving,
  onOpenChange,
  onSave,
}: {
  item: ProductImportDraftItem | null;
  isOpen: boolean;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    itemKey: string,
    product: Partial<ProductImportProductDraft>,
    variants: ProductImportVariantDraft[],
  ) => void;
}) {
  const [product, setProduct] = useState<ProductImportProductDraft | null>(null);
  const [variants, setVariants] = useState<ProductImportVariantDraft[]>([]);
  const [imagesText, setImagesText] = useState('');
  const [tagsText, setTagsText] = useState('');

  useEffect(() => {
    if (!item) return;
    setProduct({ ...item.product });
    setVariants(
      item.variants.map((variant) => ({ ...variant, attributes: { ...variant.attributes } })),
    );
    setImagesText(item.product.images.join('\n'));
    setTagsText(item.product.tags.join(', '));
  }, [item]);

  if (!item || !product) return null;

  const updateProduct = <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => {
    setProduct((current) => (current ? { ...current, [key]: value } : current));
  };

  const updateVariant = <K extends keyof ProductImportVariantDraft>(
    index: number,
    key: K,
    value: ProductImportVariantDraft[K],
  ) => {
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [key]: value } : variant,
      ),
    );
  };

  const handleSave = () => {
    onSave(
      item.key,
      {
        ...product,
        images: splitLines(imagesText),
        tags: splitList(tagsText),
      },
      variants,
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-7xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-5 pb-4 pt-6 pr-12 text-left">
          <DialogTitle>Edit import product</DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="min-w-0 space-y-6">
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>General Information</CardTitle>
                  <CardDescription>
                    Review the product fields parsed from the import file.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Product Name *</Label>
                    <Input
                      value={product.name}
                      onChange={(event) => updateProduct('name', event.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <TextInput
                      label="SKU"
                      value={product.sku ?? ''}
                      placeholder="Auto-generated if empty"
                      onChange={(value) => updateProduct('sku', value || undefined)}
                    />
                    <TextInput
                      label="Barcode (GTIN/EAN/UPC)"
                      value={product.barcode ?? ''}
                      onChange={(value) => updateProduct('barcode', value || undefined)}
                    />
                    <TextInput
                      label="Slug"
                      value={product.slug ?? ''}
                      onChange={(value) => updateProduct('slug', value || undefined)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Short Description</Label>
                    <RichTextEditor
                      value={product.short_desc ?? ''}
                      onChange={(value) => updateProduct('short_desc', value || undefined)}
                      placeholder="A brief summary of the product..."
                      minHeight={120}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Full Description</Label>
                    <RichTextEditor
                      value={product.description ?? ''}
                      onChange={(value) => updateProduct('description', value || undefined)}
                      placeholder="Describe your product in detail..."
                      minHeight={300}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Pricing</CardTitle>
                  <CardDescription>Manage the product pricing and costs.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <NumberField
                    label="Base Price *"
                    value={product.base_price}
                    onChange={(value) => updateProduct('base_price', value)}
                  />
                  <NumberField
                    label="Sale Price"
                    value={product.sale_price}
                    onChange={(value) => updateProduct('sale_price', value)}
                  />
                  <NumberField
                    label="Wholesale Price"
                    value={product.wholesale_price}
                    onChange={(value) => updateProduct('wholesale_price', value)}
                  />
                  <NumberField
                    label="Cost Price"
                    value={product.cost_price}
                    onChange={(value) => updateProduct('cost_price', value)}
                  />
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Media</CardTitle>
                  <CardDescription>
                    Use one image URL per line. The first image is the thumbnail.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <TextareaField
                    label="Images"
                    value={imagesText}
                    rows={6}
                    placeholder="https://example.com/product.jpg"
                    onChange={setImagesText}
                  />
                  {splitLines(imagesText).length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {splitLines(imagesText)
                        .slice(0, 8)
                        .map((url, index) => (
                          <div
                            key={`${url}-${index}`}
                            className="relative aspect-square overflow-hidden rounded-lg border bg-muted"
                          >
                            <Image
                              src={url}
                              alt={`Import product ${index + 1}`}
                              fill
                              className="object-contain"
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            />
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <div>
                    <CardTitle>Variants</CardTitle>
                    <CardDescription>
                      Review variant rows before committing the import.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setVariants((current) => [
                        ...current,
                        {
                          key: `manual_${Date.now()}`,
                          row_number: item.row_numbers[0] ?? 0,
                          name: '',
                          attributes: {},
                          is_active: true,
                        },
                      ])
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add variant
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {variants.length === 0 ? (
                    <div className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
                      No variants for this product.
                    </div>
                  ) : (
                    variants.map((variant, index) => (
                      <div key={variant.key} className="rounded-md border p-4">
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <div className="text-sm font-medium">Variant {index + 1}</div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              setVariants((current) =>
                                current.filter((_, variantIndex) => variantIndex !== index),
                              )
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid gap-4 md:grid-cols-3">
                          <TextInput
                            label="Name"
                            value={variant.name}
                            onChange={(value) => updateVariant(index, 'name', value)}
                          />
                          <TextInput
                            label="SKU"
                            value={variant.sku ?? ''}
                            placeholder="Auto-generated if empty"
                            onChange={(value) => updateVariant(index, 'sku', value || undefined)}
                          />
                          <NumberField
                            label="Price"
                            value={variant.price}
                            onChange={(value) => updateVariant(index, 'price', value)}
                          />
                          <NumberField
                            label="Quantity"
                            value={variant.quantity}
                            allowDecimals={false}
                            onChange={(value) => updateVariant(index, 'quantity', value)}
                          />
                          <TextInput
                            label="Image URL"
                            value={variant.image_url ?? ''}
                            onChange={(value) =>
                              updateVariant(index, 'image_url', value || undefined)
                            }
                          />
                          <CheckboxField
                            label="Active"
                            checked={variant.is_active}
                            onChange={(checked) => updateVariant(index, 'is_active', checked)}
                          />
                        </div>
                        <TextareaField
                          className="mt-4"
                          label="Options"
                          value={attributesToText(variant.attributes)}
                          rows={3}
                          placeholder="Color: Red&#10;Size: M"
                          onChange={(value) =>
                            updateVariant(index, 'attributes', textToAttributes(value))
                          }
                        />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="min-w-0 space-y-6">
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Status &amp; Visibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={product.status ?? 'ACTIVE'}
                      onValueChange={(value) =>
                        updateProduct('status', value as ProductImportProductDraft['status'])
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Active</SelectItem>
                        <SelectItem value="INACTIVE">Inactive</SelectItem>
                        <SelectItem value="DRAFT">Draft</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <CheckboxField
                    label="Featured Product"
                    checked={product.is_featured ?? false}
                    onChange={(checked) => updateProduct('is_featured', checked)}
                  />
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Organization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <TextInput
                    label="Category Path *"
                    value={product.category_path ?? ''}
                    placeholder="Parent > Child"
                    onChange={(value) => updateProduct('category_path', value || undefined)}
                  />
                  <TextInput
                    label="Brand"
                    value={product.brand_name ?? ''}
                    onChange={(value) => updateProduct('brand_name', value || undefined)}
                  />
                  <TextareaField
                    label="Tags"
                    value={tagsText}
                    rows={4}
                    placeholder="Comma separated tags"
                    onChange={setTagsText}
                  />
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Inventory Tracking</CardTitle>
                  <CardDescription>
                    Get low stock alerts when quantity hits threshold.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <NumberField
                    label="Stock Quantity *"
                    value={product.quantity}
                    allowDecimals={false}
                    onChange={(value) => updateProduct('quantity', value)}
                  />
                  <CheckboxField
                    label="Track Inventory Limits"
                    checked={product.is_tracking ?? true}
                    onChange={(checked) => updateProduct('is_tracking', checked)}
                  />
                  {(product.is_tracking ?? true) && (
                    <NumberField
                      label="Low Stock Threshold *"
                      value={product.min_quantity}
                      allowDecimals={false}
                      onChange={(value) => updateProduct('min_quantity', value)}
                    />
                  )}
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Shipping</CardTitle>
                  <CardDescription>Shipping attributes used for UK delivery rules.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CheckboxField
                    label="Physical product"
                    checked={product.is_physical ?? true}
                    onChange={(checked) => updateProduct('is_physical', checked)}
                  />
                  {(product.is_physical ?? true) && (
                    <>
                      <NumberField
                        label="Weight (kg)"
                        value={product.weight}
                        onChange={(value) => updateProduct('weight', value)}
                      />
                      <div className="grid grid-cols-3 gap-3">
                        <NumberField
                          label="Length"
                          value={product.length}
                          onChange={(value) => updateProduct('length', value)}
                        />
                        <NumberField
                          label="Width"
                          value={product.width}
                          onChange={(value) => updateProduct('width', value)}
                        />
                        <NumberField
                          label="Height"
                          value={product.height}
                          onChange={(value) => updateProduct('height', value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Parcel Type</Label>
                        <Select
                          value={product.parcel_type ?? '__none__'}
                          onValueChange={(value) =>
                            updateProduct(
                              'parcel_type',
                              value === '__none__'
                                ? undefined
                                : (value as ProductImportProductDraft['parcel_type']),
                            )
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select parcel type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">Not set</SelectItem>
                            <SelectItem value="LETTER">Letter</SelectItem>
                            <SelectItem value="LARGE_LETTER">Large letter</SelectItem>
                            <SelectItem value="SMALL_PARCEL">Small parcel</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <CheckboxField
                        label="Liquid"
                        checked={product.is_liquid ?? false}
                        onChange={(checked) => updateProduct('is_liquid', checked)}
                      />
                      <CheckboxField
                        label="Big size"
                        checked={product.is_big_size ?? false}
                        onChange={(checked) => updateProduct('is_big_size', checked)}
                      />
                      <CheckboxField
                        label="Flammable"
                        checked={product.is_flammable ?? false}
                        onChange={(checked) => updateProduct('is_flammable', checked)}
                      />
                      <CheckboxField
                        label="No free shipping"
                        checked={product.no_free_shipping ?? false}
                        onChange={(checked) => updateProduct('no_free_shipping', checked)}
                      />
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save draft
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
