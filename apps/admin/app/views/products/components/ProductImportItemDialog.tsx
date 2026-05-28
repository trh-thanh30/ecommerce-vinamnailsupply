'use client';

import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { useBrands } from '@/app/features/brands/hooks/use-brands';
import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import type {
  ProductImportDraftItem,
  ProductImportProductDraft,
  ProductImportVariantDraft,
} from '@/app/features/product-import/api/product-import.api';
import { useTags } from '@/app/features/tags/hooks/use-tags';
import { attributesToText, splitLines, splitList, textToAttributes } from '@/app/utils/helper';
import {
  CheckboxField,
  NumberField,
  TextareaField,
  TextInput,
} from '@/app/views/products/components/ProductImportFields';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Badge } from '@repo/ui/badge';
import { Checkbox } from '@repo/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Check, Folder, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse rounded-md bg-muted" />,
});

type CategoryOption = {
  id: string;
  name: string;
  path: string;
  level: number;
};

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
  const dialogBodyRef = useRef<HTMLDivElement | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [brandQuery, setBrandQuery] = useState('');
  const [showBrandPicker, setShowBrandPicker] = useState(false);
  const [tagQuery, setTagQuery] = useState('');
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const { data: categoryTree = [] } = useCategoryTree();
  const { data: brandPage } = useBrands({ limit: 1000 });
  const { data: tagPage } = useTags({ limit: 1000 });
  const uploadImage = useUploadAsset({ showSuccessToast: false });
  const categoryOptions = useMemo(() => flattenCategoryTree(categoryTree), [categoryTree]);
  const brands = useMemo(() => brandPage?.data ?? [], [brandPage]);
  const tags = useMemo(() => tagPage?.data ?? [], [tagPage]);
  const filteredCategoryOptions = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    if (!query) return categoryOptions;
    return categoryOptions.filter((category) => category.path.toLowerCase().includes(query));
  }, [categoryOptions, categoryQuery]);
  const filteredBrands = useMemo(() => {
    const query = brandQuery.trim().toLowerCase();
    if (!query) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(query));
  }, [brands, brandQuery]);
  const filteredTags = useMemo(() => {
    const query = tagQuery.trim().toLowerCase();
    if (!query) return tags;
    return tags.filter((tag) => tag.name.toLowerCase().includes(query));
  }, [tags, tagQuery]);
  const currentTagNames = useMemo(() => splitList(tagsText), [tagsText]);

  useEffect(() => {
    if (!item) return;
    setProduct({ ...item.product });
    setVariants(
      item.variants.map((variant) => ({ ...variant, attributes: { ...variant.attributes } })),
    );
    setImagesText(item.product.images.join('\n'));
    setTagsText(item.product.tags.join(', '));
    setShowCategoryPicker(Boolean(item.product.category_id));
    setShowBrandPicker(Boolean(item.product.brand_id));
    setShowTagPicker(Boolean(item.product.tag_ids?.length));
    setShowValidationErrors(false);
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
    if (hasFormValidationErrors) {
      setShowValidationErrors(true);
      const firstInvalidField = getFirstValidationField(
        pricingErrors,
        inventoryErrors,
        shippingErrors,
      );
      window.requestAnimationFrame(() => {
        scrollToValidationField(dialogBodyRef.current, firstInvalidField);
      });
      return;
    }

    const tagNames = splitList(tagsText);
    const tagNameSet = new Set(tagNames.map((tagName) => tagName.toLowerCase()));
    const tagIds = product.tag_ids?.filter((tagId) => {
      const tag = tags.find((item) => item.id === tagId);
      return tag ? tagNameSet.has(tag.name.toLowerCase()) : false;
    });

    onSave(
      item.key,
      {
        ...product,
        images: splitLines(imagesText),
        tag_ids: tagIds,
        tags: tagNames,
      },
      variants,
    );
  };

  const toggleTag = (tagId: string, tagName: string) => {
    const normalizedTagName = tagName.trim();
    if (!normalizedTagName) return;

    const exists = currentTagNames.some(
      (currentTag) => currentTag.toLowerCase() === normalizedTagName.toLowerCase(),
    );
    const nextTags = exists
      ? currentTagNames.filter(
          (currentTag) => currentTag.toLowerCase() !== normalizedTagName.toLowerCase(),
        )
      : [...currentTagNames, normalizedTagName];

    updateProduct(
      'tag_ids',
      exists
        ? product.tag_ids?.filter((currentTagId) => currentTagId !== tagId)
        : Array.from(new Set([...(product.tag_ids ?? []), tagId])),
    );
    setTagsText(nextTags.join(', '));
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;

    const uploadResults = await Promise.allSettled(
      files.map(async (file) => {
        const uploaded = await uploadImage.mutateAsync({
          file,
          params: { type: 'IMAGE', folder: 'product-import' },
        });
        return uploaded.data?.url;
      }),
    );
    const nextUrls = uploadResults
      .filter((result): result is PromiseFulfilledResult<string | undefined> => {
        return result.status === 'fulfilled';
      })
      .map((result) => result.value)
      .filter((url): url is string => Boolean(url));
    if (!nextUrls.length) return;

    setImagesText((current) => {
      const merged = [...splitLines(current), ...nextUrls];
      return Array.from(new Set(merged)).join('\n');
    });
  };

  const removeImage = (index: number) => {
    setImagesText((current) =>
      splitLines(current)
        .filter((_, itemIndex) => itemIndex !== index)
        .join('\n'),
    );
  };

  const brandSelectValue = brands.some((brand) => brand.name === product.brand_name)
    ? product.brand_name
    : '__custom__';
  const shippingErrors = getShippingValidationErrors(product);
  const inventoryErrors = getInventoryValidationErrors(product);
  const pricingErrors = getPricingValidationErrors(product);
  const hasShippingValidationErrors = Object.values(shippingErrors).some(Boolean);
  const hasInventoryValidationErrors = Object.values(inventoryErrors).some(Boolean);
  const hasPricingValidationErrors = Object.values(pricingErrors).some(Boolean);
  const hasFormValidationErrors =
    hasShippingValidationErrors || hasInventoryValidationErrors || hasPricingValidationErrors;
  const visibleShippingErrors = showValidationErrors ? shippingErrors : {};
  const visibleInventoryErrors = showValidationErrors ? inventoryErrors : {};
  const visiblePricingErrors = showValidationErrors ? pricingErrors : {};

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-7xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-5 pb-4 pt-6 pr-12 text-left">
          <DialogTitle>Edit import product</DialogTitle>
        </DialogHeader>

        <div ref={dialogBodyRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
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
                  <div data-validation-field="base_price">
                    <NumberField
                      label="Base Price *"
                      value={product.base_price}
                      error={visiblePricingErrors.base_price}
                      onChange={(value) => updateProduct('base_price', value)}
                    />
                  </div>
                  <div data-validation-field="sale_price">
                    <NumberField
                      label="Sale Price"
                      value={product.sale_price}
                      error={visiblePricingErrors.sale_price}
                      onChange={(value) => updateProduct('sale_price', value)}
                    />
                  </div>
                  <div data-validation-field="wholesale_price">
                    <NumberField
                      label="Wholesale Price"
                      value={product.wholesale_price}
                      error={visiblePricingErrors.wholesale_price}
                      onChange={(value) => updateProduct('wholesale_price', value)}
                    />
                  </div>
                  <div data-validation-field="cost_price">
                    <NumberField
                      label="Cost Price"
                      value={product.cost_price}
                      error={visiblePricingErrors.cost_price}
                      onChange={(value) => updateProduct('cost_price', value)}
                    />
                  </div>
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
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <Label>Images</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full sm:w-auto"
                      disabled={uploadImage.isPending}
                      onClick={() => mediaFileInputRef.current?.click()}
                    >
                      {uploadImage.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4" />
                      )}
                      Upload images
                    </Button>
                    <input
                      ref={mediaFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </div>
                  <TextareaField
                    label="Image URLs"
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
                            className="group relative aspect-square overflow-hidden rounded-lg border bg-muted"
                          >
                            <Image
                              src={url}
                              alt={`Import product ${index + 1}`}
                              fill
                              className="object-contain"
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            />
                            <Button
                              type="button"
                              variant="secondary"
                              size="icon-sm"
                              className="absolute right-1 top-1 h-7 w-7 opacity-100 shadow-sm sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100"
                              title="Remove image"
                              onClick={() => removeImage(index)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="min-w-0">
                <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle>Variants</CardTitle>
                    <CardDescription>
                      Review variant rows before committing the import.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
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
                          <div className="space-y-2">
                            <Label>Active</Label>
                            <label className="flex h-9 items-center justify-between gap-3 rounded-md border px-3 text-sm">
                              <span className="text-sm text-muted-foreground">
                                {variant.is_active ? 'Enabled' : 'Disabled'}
                              </span>
                              <Checkbox
                                checked={variant.is_active}
                                className="h-4 w-4"
                                onCheckedChange={(checked) =>
                                  updateVariant(index, 'is_active', Boolean(checked))
                                }
                              />
                            </label>
                          </div>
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
                  <div className="space-y-2">
                    <Label>Category source</Label>
                    <Select
                      value={showCategoryPicker ? 'existing' : 'mapped'}
                      onValueChange={(value) => {
                        const useExistingCategory = value === 'existing';
                        setShowCategoryPicker(useExistingCategory);
                        if (!useExistingCategory) {
                          updateProduct('category_id', undefined);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mapped">Use mapped category path</SelectItem>
                        <SelectItem value="existing">Choose existing category</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {showCategoryPicker && (
                    <div className="space-y-2">
                      <Label>Existing categories</Label>
                      <CategoryTreePicker
                        options={filteredCategoryOptions}
                        value={product.category_id}
                        query={categoryQuery}
                        onQueryChange={setCategoryQuery}
                        onChange={(category) => {
                          updateProduct('category_id', category?.id);
                          updateProduct('category_path', category?.path);
                        }}
                      />
                    </div>
                  )}
                  <TextInput
                    label="Category Path *"
                    value={product.category_path ?? ''}
                    placeholder="Parent > Child"
                    onChange={(value) => {
                      updateProduct('category_id', undefined);
                      setShowCategoryPicker(false);
                      updateProduct('category_path', value || undefined);
                    }}
                  />
                  <div className="space-y-2">
                    <Label>Brand source</Label>
                    <Select
                      value={showBrandPicker ? 'existing' : 'mapped'}
                      onValueChange={(value) => {
                        const useExistingBrand = value === 'existing';
                        setShowBrandPicker(useExistingBrand);
                        if (!useExistingBrand) {
                          updateProduct('brand_id', undefined);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mapped">Use mapped brand</SelectItem>
                        <SelectItem value="existing">Choose existing brand</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {showBrandPicker && (
                    <div className="space-y-2">
                      <Label>Existing brands</Label>
                      <Input
                        value={brandQuery}
                        placeholder="Search brands..."
                        onChange={(event) => setBrandQuery(event.target.value)}
                      />
                      {brandQuery.trim() && (
                        <div className="max-h-48 overflow-y-auto rounded-md border bg-background p-1">
                          {filteredBrands.slice(0, 8).map((brand) => (
                            <button
                              key={brand.id}
                              type="button"
                              className="flex w-full items-center rounded-sm px-2 py-2 text-left text-sm hover:bg-muted"
                              onClick={() => {
                                updateProduct('brand_id', brand.id);
                                updateProduct('brand_name', brand.name);
                                setBrandQuery('');
                              }}
                            >
                              <span className="truncate">{brand.name}</span>
                            </button>
                          ))}
                          {!filteredBrands.length && (
                            <div className="px-2 py-3 text-sm text-muted-foreground">
                              No brands found.
                            </div>
                          )}
                        </div>
                      )}
                      <Select
                        value={brandSelectValue}
                        onValueChange={(value) => {
                          if (value === '__custom__') return;
                          if (value === '__none__') {
                            updateProduct('brand_id', undefined);
                            updateProduct('brand_name', undefined);
                            return;
                          }
                          const brand = brands.find((item) => item.name === value);
                          updateProduct('brand_id', brand?.id);
                          updateProduct('brand_name', brand?.name);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select existing brand" />
                        </SelectTrigger>
                        <SelectContent className="max-h-64 w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2.5rem)]">
                          <SelectItem value="__custom__">Keep current brand</SelectItem>
                          <SelectItem value="__none__">No brand</SelectItem>
                          {filteredBrands.map((brand) => (
                            <SelectItem key={brand.id} value={brand.name} className="min-w-0">
                              <span className="block max-w-full truncate">{brand.name}</span>
                            </SelectItem>
                          ))}
                          {!filteredBrands.length && (
                            <div className="px-2 py-3 text-sm text-muted-foreground">
                              No brands found.
                            </div>
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <TextInput
                    label="Brand"
                    value={product.brand_name ?? ''}
                    onChange={(value) => {
                      updateProduct('brand_id', undefined);
                      setShowBrandPicker(false);
                      updateProduct('brand_name', value || undefined);
                    }}
                  />
                  <div className="space-y-2">
                    <Label>Tag source</Label>
                    <Select
                      value={showTagPicker ? 'existing' : 'mapped'}
                      onValueChange={(value) => {
                        const useExistingTags = value === 'existing';
                        setShowTagPicker(useExistingTags);
                        if (!useExistingTags) {
                          updateProduct('tag_ids', undefined);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mapped">Use mapped tags</SelectItem>
                        <SelectItem value="existing">Choose existing tags</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <TextareaField
                    label="Tags"
                    value={tagsText}
                    rows={4}
                    placeholder="Comma separated tags"
                    onChange={(value) => {
                      updateProduct('tag_ids', undefined);
                      setShowTagPicker(false);
                      setTagsText(value);
                    }}
                  />
                  {showTagPicker && tags.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Existing tags</Label>
                      <Input
                        value={tagQuery}
                        placeholder="Search tags..."
                        onChange={(event) => setTagQuery(event.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Suggested existing tags. Click a tag to add or remove it from this draft.
                        Showing up to 30 matches.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {filteredTags.slice(0, 30).map((tag) => {
                          const selected =
                            product.tag_ids?.includes(tag.id) ||
                            currentTagNames.some(
                              (currentTag) => currentTag.toLowerCase() === tag.name.toLowerCase(),
                            );

                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => toggleTag(tag.id, tag.name)}
                              className="rounded-full"
                              title={selected ? `Remove ${tag.name}` : `Add ${tag.name}`}
                            >
                              <Badge
                                variant={selected ? 'default' : 'outline'}
                                className="cursor-pointer gap-1"
                              >
                                {selected && <Check className="h-3 w-3" />}
                                {tag.name}
                              </Badge>
                            </button>
                          );
                        })}
                        {!filteredTags.length && (
                          <div className="text-sm text-muted-foreground">No tags found.</div>
                        )}
                      </div>
                    </div>
                  )}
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
                  <div data-validation-field="quantity">
                    <NumberField
                      label="Stock Quantity *"
                      value={product.quantity}
                      allowDecimals={false}
                      error={visibleInventoryErrors.quantity}
                      onChange={(value) => updateProduct('quantity', value)}
                    />
                  </div>
                  <CheckboxField
                    label="Track Inventory Limits"
                    checked={product.is_tracking ?? true}
                    onChange={(checked) => updateProduct('is_tracking', checked)}
                  />
                  {(product.is_tracking ?? true) && (
                    <div data-validation-field="min_quantity">
                      <NumberField
                        label="Low Stock Threshold *"
                        value={product.min_quantity}
                        allowDecimals={false}
                        error={visibleInventoryErrors.min_quantity}
                        onChange={(value) => updateProduct('min_quantity', value)}
                      />
                    </div>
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
                      <div data-validation-field="weight">
                        <NumberField
                          label="Weight (kg)"
                          value={product.weight}
                          suffix="kg"
                          error={visibleShippingErrors.weight}
                          onChange={(value) => updateProduct('weight', value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div data-validation-field="length">
                          <NumberField
                            label="Length (cm)"
                            value={product.length}
                            suffix="cm"
                            error={visibleShippingErrors.length}
                            onChange={(value) => updateProduct('length', value)}
                          />
                        </div>
                        <div data-validation-field="width">
                          <NumberField
                            label="Width (cm)"
                            value={product.width}
                            suffix="cm"
                            error={visibleShippingErrors.width}
                            onChange={(value) => updateProduct('width', value)}
                          />
                        </div>
                        <div data-validation-field="height">
                          <NumberField
                            label="Height (cm)"
                            value={product.height}
                            suffix="cm"
                            error={visibleShippingErrors.height}
                            onChange={(value) => updateProduct('height', value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2" data-validation-field="parcel_type">
                        <Label data-invalid={!!visibleShippingErrors.parcel_type || undefined}>
                          Parcel Type
                        </Label>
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
                        {visibleShippingErrors.parcel_type && (
                          <p className="text-xs text-red-500">
                            {visibleShippingErrors.parcel_type}
                          </p>
                        )}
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

function CategoryTreePicker({
  options,
  value,
  query,
  onQueryChange,
  onChange,
}: {
  options: CategoryOption[];
  value?: string;
  query: string;
  onQueryChange: (query: string) => void;
  onChange: (category: CategoryOption | undefined) => void;
}) {
  const selectedCount = value ? 1 : 0;

  return (
    <div className="rounded-md border bg-background">
      <div className="border-b p-2">
        <Input
          value={query}
          placeholder="Search categories..."
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </div>

      <div className="max-h-64 overflow-y-auto p-1">
        {options.map((category) => {
          const selected = value === category.id;

          return (
            <div
              key={category.id}
              className="flex min-w-0 items-center gap-2 rounded-sm px-2 py-2 hover:bg-muted"
              style={{ paddingLeft: 8 + category.level * 16 }}
            >
              <Checkbox
                checked={selected}
                onCheckedChange={(checked) => onChange(checked ? category : undefined)}
              />
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
                title={category.path}
                onClick={() => onChange(category)}
              >
                <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{category.name}</span>
              </button>
            </div>
          );
        })}

        {!options.length && (
          <div className="px-2 py-4 text-sm text-muted-foreground">No categories found.</div>
        )}
      </div>

      <div className="flex items-center justify-between border-t px-2 py-2 text-xs text-muted-foreground">
        <span>{selectedCount} selected</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={!value}
          onClick={() => onChange(undefined)}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}

function getShippingValidationErrors(product: ProductImportProductDraft) {
  const errors: Partial<Record<'parcel_type' | 'weight' | 'length' | 'width' | 'height', string>> =
    {};
  const isPhysical = product.is_physical !== false;
  const requiresWeight =
    isPhysical && (product.is_liquid || product.is_flammable || product.is_big_size);

  if (!requiresWeight) return errors;

  const hasWeight = Number(product.weight ?? 0) > 0;

  if (!hasWeight) {
    errors.weight = 'Weight is required for liquid, flammable, or big size products.';
  }

  return errors;
}

function getFirstValidationField(
  pricingErrors: Partial<
    Record<'base_price' | 'sale_price' | 'wholesale_price' | 'cost_price', string>
  >,
  inventoryErrors: Partial<Record<'quantity' | 'min_quantity', string>>,
  shippingErrors: Partial<Record<'parcel_type' | 'weight' | 'length' | 'width' | 'height', string>>,
) {
  const fieldOrder = [
    'base_price',
    'sale_price',
    'wholesale_price',
    'cost_price',
    'quantity',
    'min_quantity',
    'parcel_type',
    'weight',
    'length',
    'width',
    'height',
  ] as const;
  const errors = { ...pricingErrors, ...inventoryErrors, ...shippingErrors };

  return fieldOrder.find((field) => Boolean(errors[field]));
}

function scrollToValidationField(container: HTMLDivElement | null, field?: string) {
  if (!container || !field) return;

  const target = container.querySelector<HTMLElement>(`[data-validation-field="${field}"]`);
  if (!target) return;

  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const top = targetRect.top - containerRect.top + container.scrollTop - 24;

  container.scrollTo({
    top: Math.max(0, top),
    behavior: 'smooth',
  });
}

function getInventoryValidationErrors(product: ProductImportProductDraft) {
  const errors: Partial<Record<'quantity' | 'min_quantity', string>> = {};

  if (product.is_tracking === false) return errors;

  if (product.quantity === undefined || product.quantity === null) {
    errors.quantity = 'Stock quantity is required when tracking is enabled.';
  }

  if (product.min_quantity === undefined || product.min_quantity === null) {
    errors.min_quantity = 'Low stock threshold is required when tracking is enabled.';
  }

  return errors;
}

function getPricingValidationErrors(product: ProductImportProductDraft) {
  const errors: Partial<
    Record<'base_price' | 'sale_price' | 'wholesale_price' | 'cost_price', string>
  > = {};

  if (product.base_price === undefined || product.base_price === null) {
    errors.base_price = 'Base price is required.';
  } else if (product.base_price < 0) {
    errors.base_price = 'Base price must be at least 0.';
  }

  if (product.sale_price !== undefined && product.sale_price < 0) {
    errors.sale_price = 'Sale price must be at least 0.';
  }

  if (product.wholesale_price !== undefined && product.wholesale_price < 0) {
    errors.wholesale_price = 'Wholesale price must be at least 0.';
  }

  if (
    product.wholesale_price !== undefined &&
    product.base_price !== undefined &&
    product.wholesale_price >= product.base_price
  ) {
    errors.wholesale_price = 'Wholesale price must be lower than base price.';
  }

  if (product.cost_price !== undefined && product.cost_price < 0) {
    errors.cost_price = 'Cost price must be at least 0.';
  }

  return errors;
}

function flattenCategoryTree(
  categories: CategoryTree[],
  parentPath = '',
  level = 0,
): CategoryOption[] {
  return categories.flatMap((category) => {
    const path = parentPath ? `${parentPath} > ${category.name}` : category.name;
    return [
      {
        id: category.id,
        name: category.name,
        path,
        level,
      },
      ...flattenCategoryTree(category.children ?? [], path, level + 1),
    ];
  });
}
