'use client';

import { useDiscardConfirmation } from '@/app/components/ui/discard-button';

import { BrandSelect } from '@/app/features/brands/components/BrandSelect';
import { CreateBrandModal } from '@/app/features/brands/components/CreateBrandModal';
import { CategorySelect } from '@/app/features/categories/components/CategorySelect';
import { CreateCategoryModal } from '@/app/features/categories/components/CreateCategoryModal';
import {
  type CreateProductFormPayload,
  type Product,
  type UpdateProductFormPayload,
} from '@/app/features/products/api/product.api';
import { DynamicTagInput } from '@/app/features/products/components/DynamicTagInput';
import { VariantSection } from '@/app/features/products/components/VariantSection';
import { useCreateProduct, useUpdateProduct } from '@/app/features/products/hooks/use-products';
import { CreateTaxCategoryModal } from '@/app/features/tax-categories/components/CreateTaxCategoryModal';
import { useTaxCategories } from '@/app/features/tax-categories/hooks/use-tax-categories';
import { productSchema, type ProductFormValues } from '@/app/schema/product.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { MAX_PRODUCT_IMAGES, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { cn } from '@repo/ui/lib/utils';
import { NumericInput } from '@repo/ui/numeric-input';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  ChevronLeft,
  Loader2,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse bg-muted rounded-md" />,
});

interface ProductFormViewProps {
  productId?: string;
  initialData?: Partial<ProductFormValues>;
  mode?: 'create' | 'edit' | 'details';
  className?: string;
  formId?: string;
  onSuccess?: (product: Product) => void;
  actionsPlacement?: 'header' | 'footer' | 'none';
  showBackButton?: boolean;
  showHeaderTitle?: boolean;
  showMobileQuickActions?: boolean;
}

type ProductFormVariant = NonNullable<ProductFormValues['variants']>[number];

function getRepresentativeVariantPricing(variants: ProductFormVariant[]) {
  if (variants.length === 0) return null;

  return variants.reduce((lowest, variant) => (variant.price < lowest.price ? variant : lowest));
}

function hasMessage(value: unknown): value is { message?: unknown } {
  return typeof value === 'object' && value !== null && 'message' in value;
}

function getFirstErrorPath(errors: Record<string, unknown>, prefix = ''): string | undefined {
  for (const [key, value] of Object.entries(errors)) {
    if (!value) continue;

    const path = prefix ? `${prefix}.${key}` : key;
    if (hasMessage(value) && value.message) {
      return path;
    }

    if (typeof value === 'object') {
      const nestedPath = getFirstErrorPath(value as Record<string, unknown>, path);
      if (nestedPath) return nestedPath;
    }
  }

  return undefined;
}

function findFieldElement(fieldPath: string): HTMLElement | null {
  const fieldName = fieldPath;
  const fieldId = fieldPath.split('.').at(-1) ?? fieldPath;

  return (
    document.querySelector<HTMLElement>(`[name="${fieldName}"]`) ||
    document.getElementById(fieldName) ||
    document.getElementById(fieldId) ||
    document.querySelector<HTMLElement>(`label[for="${fieldId}"]`) ||
    document.querySelector<HTMLElement>('[aria-invalid="true"]')
  );
}

export function ProductFormView({
  productId,
  initialData,
  mode = 'create',
  className,
  formId,
  onSuccess,
  actionsPlacement = 'header',
  showBackButton = true,
  showHeaderTitle = true,
  showMobileQuickActions = true,
}: ProductFormViewProps) {
  const router = useRouter();
  const toast = useToast();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(productId ?? '');
  const { data: taxCategories = [] } = useTaxCategories();

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [isTaxCategoryModalOpen, setIsTaxCategoryModalOpen] = useState(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  const isSubmitting = createProduct.isPending || updateProduct.isPending;

  const initialTags = useMemo(() => {
    const tags = Array.isArray(initialData?.tags)
      ? initialData.tags
      : typeof initialData?.tags === 'string'
        ? (initialData.tags as string).split(',').map((t) => t.trim())
        : [];

    return tags.filter(Boolean);
  }, [initialData?.tags]);

  const initialVariantPricing = useMemo(
    () => getRepresentativeVariantPricing(initialData?.variants ?? []),
    [initialData?.variants],
  );

  const defaultFormValues = useMemo<ProductFormValues>(
    () => ({
      ...initialData,
      name: initialData?.name || '',
      sku: initialData?.sku ?? '',
      barcode: initialData?.barcode ?? '',
      description: initialData?.description ?? '',
      short_desc: initialData?.short_desc ?? '',
      images: initialData?.images || [],
      image_files: initialData?.image_files || [],
      category_id: initialData?.category_id || '',
      tax_category_id: initialData?.tax_category_id || '',
      brand_id: initialData?.brand_id || '',
      base_price:
        initialVariantPricing?.price ?? initialData?.base_price ?? (undefined as unknown as number),
      sale_price: initialVariantPricing ? undefined : initialData?.sale_price,
      wholesale_price: initialVariantPricing
        ? initialVariantPricing.wholesale_price
        : initialData?.wholesale_price,
      cost_price: initialVariantPricing
        ? initialVariantPricing.cost_price
        : initialData?.cost_price,
      weight: initialData?.weight,
      is_physical: initialData?.is_physical ?? true,
      length: initialData?.length,
      width: initialData?.width,
      height: initialData?.height,
      parcel_type: initialData?.parcel_type,
      is_liquid: initialData?.is_liquid ?? false,
      is_big_size: initialData?.is_big_size ?? false,
      is_flammable: initialData?.is_flammable ?? false,
      no_free_shipping: initialData?.no_free_shipping ?? false,
      status: initialData?.status || 'ACTIVE',
      is_featured: initialData?.is_featured || false,
      is_tracking: initialData?.is_tracking ?? false,
      min_quantity: initialData?.min_quantity ?? 0,
      quantity: initialData?.quantity ?? 0,
      tag_items: initialTags.length > 0 ? initialTags.map((v) => ({ value: v })) : [{ value: '' }],
      variants: initialData?.variants || [],
    }),
    [initialData, initialTags, initialVariantPricing],
  );

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: defaultFormValues,
  });

  const watchedVariantsValue = useWatch({ control: form.control, name: 'variants' });
  const watchedVariants = useMemo(() => watchedVariantsValue || [], [watchedVariantsValue]);
  const hasVariants = watchedVariants.length > 0;
  const representativeVariantPricing = useMemo(
    () => getRepresentativeVariantPricing(watchedVariants),
    [watchedVariants],
  );

  // Keep form in sync with initialData, especially for 'details' mode where data might load async
  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      form.reset(defaultFormValues);
    }
  }, [defaultFormValues, initialData, form]);

  useEffect(() => {
    if (!representativeVariantPricing) return;

    form.setValue('base_price', representativeVariantPricing.price, { shouldValidate: true });
    form.setValue('sale_price', undefined, { shouldValidate: true });
    form.setValue('wholesale_price', representativeVariantPricing.wholesale_price, {
      shouldValidate: true,
    });
    form.setValue('cost_price', representativeVariantPricing.cost_price, { shouldValidate: true });
  }, [form, representativeVariantPricing]);

  const initImages = useMemo(() => {
    const urls: string[] = [];
    if (Array.isArray(initialData?.images)) {
      initialData.images.forEach((img) => {
        if (typeof img === 'string' && img && !urls.includes(img)) {
          urls.push(img);
        }
      });
    }
    return urls;
  }, [initialData?.images]);
  const [previewImages, setPreviewImages] = useState<string[]>(initImages);
  const hasReachedImageLimit = previewImages.length >= MAX_PRODUCT_IMAGES;

  useEffect(() => {
    setPreviewImages(initImages);
    if (initImages.length > 0) {
      // Sync back to form to treat all initial images uniformly
      form.setValue('images', initImages, { shouldDirty: false });
    }
  }, [initImages, form]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const selectedFiles = Array.from(files);
    const availableSlots = Math.max(MAX_PRODUCT_IMAGES - previewImages.length, 0);
    const newFiles = selectedFiles.slice(0, availableSlots);

    if (availableSlots === 0) {
      toast.error(`A product can have up to ${MAX_PRODUCT_IMAGES} images`);
      e.target.value = '';
      return;
    }

    if (selectedFiles.length > availableSlots) {
      toast.error(
        `Only ${availableSlots} more image${availableSlots === 1 ? '' : 's'} can be added`,
      );
    }

    const existingFileObjs = form.getValues('image_files') || [];

    // Set for submission
    form.setValue('image_files', [...existingFileObjs, ...newFiles], { shouldDirty: true });

    // Set for preview
    const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
    setPreviewImages((prev) => [...prev, ...newPreviews]);
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    // Remove from previews
    const newPreviews = [...previewImages];
    newPreviews.splice(index, 1);
    setPreviewImages(newPreviews);

    const currentFiles = form.getValues('image_files') || [];
    const formImages = form.getValues('images');
    const existingUrls = Array.isArray(formImages)
      ? formImages.filter((img): img is string => typeof img === 'string')
      : initImages;

    if (index >= existingUrls.length) {
      // It's a new file
      const fileIndex = index - existingUrls.length;
      const newFiles = [...currentFiles];
      newFiles.splice(fileIndex, 1);
      form.setValue('image_files', newFiles, { shouldDirty: true });
    } else {
      // It's an existing URL, remove from 'images' payload
      const newUrls = [...existingUrls];
      newUrls.splice(index, 1);
      form.setValue('images', newUrls as string[], { shouldDirty: true });
    }
  };

  const onSubmit = (data: ProductFormValues) => {
    // Ensure tags are always an array of strings
    const formattedTags = (data.tag_items || []).map((item) => item.value.trim()).filter(Boolean);

    // Build the product payload explicitly to satisfy the API types.
    // The first image in previewImages is the de-facto thumbnail.
    const allStringUrls = (data.images ?? []).filter(
      (img): img is string => typeof img === 'string',
    );
    const allFiles = data.image_files || [];
    const submittedVariants = data.variants || [];
    const submittedVariantPricing = getRepresentativeVariantPricing(submittedVariants);

    const productPayload: CreateProductFormPayload = {
      name: data.name,
      category_id: data.category_id,
      tax_category_id: data.tax_category_id,
      brand_id: data.brand_id,
      base_price: submittedVariantPricing?.price ?? data.base_price,
      sku: data.sku,
      barcode: data.barcode,
      description: data.description,
      short_desc: data.short_desc,
      sale_price: submittedVariantPricing ? undefined : data.sale_price,
      wholesale_price: submittedVariantPricing
        ? submittedVariantPricing.wholesale_price
        : data.wholesale_price,
      cost_price: submittedVariantPricing ? submittedVariantPricing.cost_price : data.cost_price,
      weight: data.weight,
      is_physical: data.is_physical ?? true,
      length: data.length,
      width: data.width,
      height: data.height,
      parcel_type: data.parcel_type,
      is_liquid: data.is_liquid ?? false,
      is_big_size: data.is_big_size ?? false,
      is_flammable: data.is_flammable ?? false,
      no_free_shipping: data.no_free_shipping ?? false,
      status: data.status,
      is_featured: data.is_featured,
      is_tracking: data.is_tracking,
      min_quantity: data.min_quantity,
      quantity: data.quantity,
      tags: formattedTags,
      images: allStringUrls,
      image_files: allFiles,
      variants: submittedVariants.map((v) => ({
        name: v.name,
        sku: v.sku,
        barcode: v.barcode,
        price: v.price,
        wholesale_price: v.wholesale_price,
        cost_price: v.cost_price,
        weight: v.weight,
        length: v.length,
        width: v.width,
        height: v.height,
        options: (v.options || [])
          .filter((opt) => opt.name && opt.value)
          .map((opt) => ({ name: opt.name, value: opt.value })),
        image_url: v.image_url,
        is_active: v.is_active,
        quantity: v.quantity,
        min_quantity: v.min_quantity,
        is_tracking: v.is_tracking,
      })),
    };

    if ((mode === 'edit' || mode === 'details') && productId) {
      // Omit variants from update payload as they are handled separately in edit mode
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { variants: _, ...rawUpdatePayload } = productPayload;
      const updatePayload: UpdateProductFormPayload = { ...rawUpdatePayload };
      if (submittedVariantPricing) {
        delete updatePayload.base_price;
        delete updatePayload.sale_price;
        delete updatePayload.wholesale_price;
        delete updatePayload.cost_price;
      }
      updateProduct.mutate(updatePayload as UpdateProductFormPayload, {
        onSuccess: (product) => {
          toast.success('Product updated successfully');
          if (onSuccess) {
            onSuccess(product);
            return;
          }

          router.push('/products');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to update product');
        },
      });
    } else {
      createProduct.mutate(productPayload, {
        onSuccess: (product) => {
          toast.success('Product and variants created successfully');
          if (onSuccess) {
            onSuccess(product);
            return;
          }

          router.push('/products');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to create product');
        },
      });
    }
  };

  const handleBack = () => {
    setIsQuickActionOpen(false);
    router.back();
  };

  const handleDiscard = () => {
    form.reset(defaultFormValues);
    setPreviewImages(initImages);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsQuickActionOpen(false);
  };

  const { canDiscard, requestDiscard, confirmationDialog } = useDiscardConfirmation(
    form.formState.isDirty || JSON.stringify(previewImages) !== JSON.stringify(initImages),
    handleDiscard,
  );

  const handleQuickSubmit = () => {
    setIsQuickActionOpen(false);
    void form.handleSubmit(onSubmit, handleInvalidSubmit)();
  };

  const handleInvalidSubmit = (errors: FieldErrors<ProductFormValues>) => {
    const firstErrorPath = getFirstErrorPath(errors as Record<string, unknown>);
    if (!firstErrorPath) return;

    const element = findFieldElement(firstErrorPath);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      if (element && 'focus' in element) {
        element.focus({ preventScroll: true });
      }
    }, 250);
  };

  const isTracking = form.watch('is_tracking');
  const isPhysical = form.watch('is_physical') !== false;
  const requiresMeasuredShipping =
    isPhysical &&
    (form.watch('is_liquid') || form.watch('is_flammable') || form.watch('is_big_size'));
  const isReadOnly = false; // Form is always editable in this view
  const hasEnteredProductPricing =
    Number(form.watch('base_price') || 0) > 0 ||
    form.watch('sale_price') !== undefined ||
    form.watch('wholesale_price') !== undefined ||
    form.watch('cost_price') !== undefined;
  const actionButtons = (
    <>
      <Button
        variant="outline"
        type="button"
        className="w-full sm:w-auto"
        onClick={requestDiscard}
        disabled={!canDiscard || isSubmitting}
      >
        Discard
      </Button>

      <Button
        type={formId && actionsPlacement === 'footer' ? 'submit' : 'button'}
        form={formId}
        disabled={isSubmitting}
        className="w-full cursor-pointer sm:w-auto"
        onClick={
          formId && actionsPlacement === 'footer'
            ? undefined
            : () => {
                void form.handleSubmit(onSubmit, handleInvalidSubmit)();
              }
        }
      >
        {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
        {mode === 'create' ? 'Save Product' : 'Update Product'}
      </Button>
    </>
  );

  return (
    <>
      {confirmationDialog}
      <form
        id={formId}
        onSubmit={form.handleSubmit(onSubmit, handleInvalidSubmit)}
        className={cn('mx-auto max-w-6xl space-y-4 pb-10 sm:space-y-6', className)}
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {(showBackButton || showHeaderTitle) && (
            <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
              {showBackButton && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
                >
                  <Link href="/products">
                    <ChevronLeft className="h-4 w-4" />
                    Back to products
                  </Link>
                </Button>
              )}
              {showHeaderTitle && (
                <h2 className="w-full min-w-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">
                  {mode === 'create' ? 'Add Product' : 'Edit Product'}
                </h2>
              )}
            </div>
          )}
          {actionsPlacement === 'header' && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">{actionButtons}</div>
          )}
        </div>

        <div className="grid min-w-0 gap-6 lg:grid-cols-3">
          {/* Left Column: Main Information */}
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <Card className="min-w-0">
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
                    disabled={isReadOnly}
                  />
                  {form.formState.errors.name && (
                    <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sku">SKU</Label>
                    <Input
                      id="sku"
                      placeholder="JKT-001"
                      {...form.register('sku')}
                      disabled={isReadOnly}
                    />
                    {!isReadOnly && (
                      <span className="text-xs font-medium text-gray-400">
                        Auto-generated if empty
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="barcode">Barcode (GTIN/EAN/UPC)</Label>
                    <Input
                      id="barcode"
                      placeholder="123456789"
                      {...form.register('barcode')}
                      disabled={isReadOnly}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="short_desc">Short Description</Label>
                  <Controller
                    name="short_desc"
                    control={form.control}
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="A brief summary of the product..."
                        minHeight={100}
                        readOnly={isReadOnly}
                      />
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Full Description</Label>
                  <Controller
                    name="description"
                    control={form.control}
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value || ''}
                        onChange={field.onChange}
                        placeholder="Describe your product in detail..."
                        minHeight={300}
                        readOnly={isReadOnly}
                      />
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            {!hasVariants && (
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle>Pricing</CardTitle>
                  <CardDescription>Manage your product&apos;s pricing and costs.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="base_price"
                      data-invalid={!!form.formState.errors.base_price || undefined}
                    >
                      Base Price *
                    </Label>
                    <div className="relative">
                      <Controller
                        name="base_price"
                        control={form.control}
                        render={({ field }) => (
                          <NumericInput
                            id="base_price"
                            prefix="$"
                            allowDecimals
                            useGrouping={false}
                            aria-invalid={!!form.formState.errors.base_price}
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={isReadOnly}
                          />
                        )}
                      />
                    </div>
                    {form.formState.errors.base_price && (
                      <p className="text-xs text-red-500">
                        {form.formState.errors.base_price.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sale_price">Sale Price</Label>
                    <Controller
                      name="sale_price"
                      control={form.control}
                      render={({ field }) => (
                        <NumericInput
                          id="sale_price"
                          prefix="$"
                          allowDecimals
                          useGrouping={false}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isReadOnly}
                        />
                      )}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="wholesale_price">Wholesale Price</Label>
                    <Controller
                      name="wholesale_price"
                      control={form.control}
                      render={({ field }) => (
                        <NumericInput
                          id="wholesale_price"
                          prefix="$"
                          allowDecimals
                          useGrouping={false}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isReadOnly}
                        />
                      )}
                    />
                    {form.formState.errors.wholesale_price && (
                      <p className="text-xs text-red-500">
                        {form.formState.errors.wholesale_price.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cost_price">Cost Price</Label>
                    <Controller
                      name="cost_price"
                      control={form.control}
                      render={({ field }) => (
                        <NumericInput
                          id="cost_price"
                          prefix="$"
                          allowDecimals
                          useGrouping={false}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isReadOnly}
                        />
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Media</CardTitle>
                <CardDescription>
                  {isReadOnly ? (
                    'Product images.'
                  ) : (
                    <>
                      Up to {MAX_PRODUCT_IMAGES} images. The first image is used as the product
                      thumbnail. ({previewImages.length}/{MAX_PRODUCT_IMAGES})
                    </>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {!isReadOnly && !hasReachedImageLimit && (
                    <div
                      className="aspect-square border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground">Upload</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                      />
                    </div>
                  )}
                  {previewImages.map((url, i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-lg bg-surface-subtle relative group"
                    >
                      <Image
                        src={
                          url.startsWith('/') || url.startsWith('http') || url.startsWith('blob:')
                            ? url
                            : `/${url}`
                        }
                        alt={`Product ${i}`}
                        fill
                        unoptimized
                        className="object-contain rounded-lg "
                      />
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => removeImage(i)}
                          className="absolute top-1 right-1 p-1 bg-background/80 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  {isReadOnly && previewImages.length === 0 && (
                    <div className="col-span-2 py-8 text-center text-muted-foreground italic text-sm sm:col-span-3 lg:col-span-4">
                      No images uploaded
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Controller
              name="variants"
              control={form.control}
              render={({ field }) => (
                <VariantSection
                  variants={field.value || []}
                  onChange={field.onChange}
                  readOnly={isReadOnly}
                  productId={productId}
                  warnBeforeFirstVariant={!hasVariants && hasEnteredProductPricing}
                />
              )}
            />
          </div>

          {/* Right Column: Sidebar Options */}
          <div className="min-w-0 space-y-6">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Status &amp; Visibility</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Controller
                    name="status"
                    control={form.control}
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        disabled={isReadOnly}
                      >
                        <SelectTrigger id="status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="INACTIVE">Inactive</SelectItem>
                          <SelectItem value="DRAFT">Draft</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                <div className="flex items-center justify-between space-x-2 pt-2">
                  <Label htmlFor="is_featured" className="cursor-pointer">
                    Featured Product
                  </Label>
                  <input
                    type="checkbox"
                    id="is_featured"
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    {...form.register('is_featured')}
                    disabled={isReadOnly}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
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
                  <div className="flex gap-2">
                    <Controller
                      name="category_id"
                      control={form.control}
                      render={({ field }) => (
                        <div className="flex-1">
                          <CategorySelect
                            data-invalid={!!form.formState.errors.category_id}
                            aria-invalid={!!form.formState.errors.category_id}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select Category"
                            disabled={isReadOnly}
                          />
                        </div>
                      )}
                    />
                    {!isReadOnly && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="h-10 w-10 shrink-0"
                        onClick={() => setIsCategoryModalOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {form.formState.errors.category_id && (
                    <p className="text-xs text-red-500">
                      {form.formState.errors.category_id.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="brand_id"
                    data-invalid={!!form.formState.errors.brand_id || undefined}
                  >
                    Brand
                  </Label>
                  <div className="flex gap-2">
                    <Controller
                      name="brand_id"
                      control={form.control}
                      render={({ field }) => (
                        <div className="flex-1">
                          <BrandSelect
                            data-invalid={!!form.formState.errors.brand_id}
                            aria-invalid={!!form.formState.errors.brand_id}
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select Brand"
                            disabled={isReadOnly}
                          />
                        </div>
                      )}
                    />
                    {!isReadOnly && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="h-10 w-10 shrink-0"
                        onClick={() => setIsBrandModalOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {form.formState.errors.brand_id && (
                    <p className="text-xs text-red-500">{form.formState.errors.brand_id.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="tax_category_id"
                    data-invalid={!!form.formState.errors.tax_category_id || undefined}
                  >
                    Tax Category *
                  </Label>
                  <div className="flex gap-2">
                    <Controller
                      name="tax_category_id"
                      control={form.control}
                      render={({ field }) => (
                        <div className="flex-1">
                          <Select
                            onValueChange={field.onChange}
                            value={field.value || undefined}
                            disabled={isReadOnly}
                          >
                            <SelectTrigger
                              id="tax_category_id"
                              aria-invalid={!!form.formState.errors.tax_category_id}
                            >
                              <SelectValue placeholder="Select tax category" />
                            </SelectTrigger>
                            <SelectContent>
                              {taxCategories.map((taxCategory) => (
                                <SelectItem key={taxCategory.id} value={taxCategory.id}>
                                  {taxCategory.name} ({Number(taxCategory.rate).toFixed(2)}%)
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    />
                    {!isReadOnly && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="h-10 w-10 shrink-0"
                        onClick={() => setIsTaxCategoryModalOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {!isReadOnly && (
                    <p className="text-[10px] text-muted-foreground">
                      Product prices are treated as VAT-inclusive.
                    </p>
                  )}
                  {form.formState.errors.tax_category_id && (
                    <p className="text-xs text-red-500">
                      {form.formState.errors.tax_category_id.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <DynamicTagInput
                    control={form.control}
                    register={form.register}
                    name="tag_items"
                    readOnly={isReadOnly}
                  />
                  {!isReadOnly && (
                    <p className="text-[10px] text-muted-foreground">
                      Add tags to help customers find this product.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Inventory Tracking</CardTitle>
                <CardDescription>
                  {isReadOnly
                    ? 'Inventory tracking settings.'
                    : 'Get low stock alerts when quantity hits threshold.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label
                      htmlFor="quantity"
                      data-invalid={!!form.formState.errors.quantity || undefined}
                    >
                      Stock Quantity *
                    </Label>
                    <Controller
                      name="quantity"
                      control={form.control}
                      render={({ field }) => (
                        <NumericInput
                          id="quantity"
                          placeholder="Enter current stock..."
                          aria-invalid={!!form.formState.errors.quantity}
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={isReadOnly}
                        />
                      )}
                    />
                    {form.formState.errors.quantity && (
                      <p className="text-xs text-red-500">
                        {form.formState.errors.quantity.message}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between space-x-2 border-t pt-4">
                    <div>
                      <Label htmlFor="is_tracking" className="cursor-pointer">
                        Track Inventory Limits
                      </Label>
                      {!isReadOnly && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          Get low stock alerts when quantity hits threshold.
                        </p>
                      )}
                    </div>
                    <input
                      type="checkbox"
                      id="is_tracking"
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                      {...form.register('is_tracking')}
                      disabled={isReadOnly}
                    />
                  </div>

                  {isTracking && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300 border-t pt-4">
                      <Label
                        htmlFor="min_quantity"
                        data-invalid={!!form.formState.errors.min_quantity || undefined}
                      >
                        Low Stock Threshold *
                      </Label>
                      <Controller
                        name="min_quantity"
                        control={form.control}
                        render={({ field }) => (
                          <NumericInput
                            id="min_quantity"
                            placeholder="e.g. 5 — alert when stock drops below this"
                            aria-invalid={!!form.formState.errors.min_quantity}
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={isReadOnly}
                          />
                        )}
                      />
                      {form.formState.errors.min_quantity && (
                        <p className="text-xs text-red-500">
                          {form.formState.errors.min_quantity.message}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Shipping</CardTitle>
                <CardDescription>
                  Parcel metadata used for UK carrier rate matching.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between space-x-2">
                  <div>
                    <Label htmlFor="is_physical" className="cursor-pointer">
                      Physical Product
                    </Label>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Parcel dimensions and type.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    id="is_physical"
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    {...form.register('is_physical')}
                    disabled={isReadOnly}
                  />
                </div>

                {isPhysical && (
                  <div className="space-y-4 border-t pt-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between space-x-2">
                        <Label htmlFor="is_liquid" className="cursor-pointer">
                          Liquid product
                        </Label>
                        <Controller
                          name="is_liquid"
                          control={form.control}
                          render={({ field }) => (
                            <input
                              type="checkbox"
                              id="is_liquid"
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                              checked={Boolean(field.value)}
                              onChange={(event) => field.onChange(event.target.checked)}
                              onBlur={field.onBlur}
                              ref={field.ref}
                              disabled={isReadOnly}
                            />
                          )}
                        />
                      </div>
                      <div className="flex items-center justify-between space-x-2">
                        <Label htmlFor="is_big_size" className="cursor-pointer">
                          Big size product
                        </Label>
                        <Controller
                          name="is_big_size"
                          control={form.control}
                          render={({ field }) => (
                            <input
                              type="checkbox"
                              id="is_big_size"
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                              checked={Boolean(field.value)}
                              onChange={(event) => field.onChange(event.target.checked)}
                              onBlur={field.onBlur}
                              ref={field.ref}
                              disabled={isReadOnly}
                            />
                          )}
                        />
                      </div>
                      <div className="flex items-center justify-between space-x-2">
                        <Label htmlFor="is_flammable" className="cursor-pointer">
                          Flammable / restricted
                        </Label>
                        <Controller
                          name="is_flammable"
                          control={form.control}
                          render={({ field }) => (
                            <input
                              type="checkbox"
                              id="is_flammable"
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                              checked={Boolean(field.value)}
                              onChange={(event) => field.onChange(event.target.checked)}
                              onBlur={field.onBlur}
                              ref={field.ref}
                              disabled={isReadOnly}
                            />
                          )}
                        />
                      </div>
                    </div>

                    {requiresMeasuredShipping && (
                      <>
                        <div className="space-y-2">
                          <Label
                            htmlFor="parcel_type"
                            data-invalid={!!form.formState.errors.parcel_type || undefined}
                          >
                            Parcel Type
                          </Label>
                          <Controller
                            name="parcel_type"
                            control={form.control}
                            render={({ field }) => (
                              <Select
                                onValueChange={field.onChange}
                                value={field.value}
                                disabled={isReadOnly}
                              >
                                <SelectTrigger id="parcel_type">
                                  <SelectValue placeholder="Select parcel type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="LETTER">Letter</SelectItem>
                                  <SelectItem value="LARGE_LETTER">Large Letter</SelectItem>
                                  <SelectItem value="SMALL_PARCEL">Small Parcel</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                          {form.formState.errors.parcel_type && (
                            <p className="text-xs text-red-500">
                              {form.formState.errors.parcel_type.message}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label
                              htmlFor="weight"
                              data-invalid={!!form.formState.errors.weight || undefined}
                            >
                              Weight (kg)
                            </Label>
                            <Controller
                              name="weight"
                              control={form.control}
                              render={({ field }) => (
                                <NumericInput
                                  id="weight"
                                  suffix="kg"
                                  allowDecimals
                                  useGrouping={false}
                                  placeholder="0.00"
                                  value={field.value}
                                  onValueChange={field.onChange}
                                  disabled={isReadOnly}
                                />
                              )}
                            />
                            {form.formState.errors.weight && (
                              <p className="text-xs text-red-500">
                                {form.formState.errors.weight.message}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2">
                            <Label
                              htmlFor="length"
                              data-invalid={!!form.formState.errors.length || undefined}
                            >
                              Length (cm)
                            </Label>
                            <Controller
                              name="length"
                              control={form.control}
                              render={({ field }) => (
                                <NumericInput
                                  id="length"
                                  suffix="cm"
                                  allowDecimals
                                  useGrouping={false}
                                  value={field.value}
                                  onValueChange={field.onChange}
                                  disabled={isReadOnly}
                                />
                              )}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label
                              htmlFor="width"
                              data-invalid={!!form.formState.errors.width || undefined}
                            >
                              Width (cm)
                            </Label>
                            <Controller
                              name="width"
                              control={form.control}
                              render={({ field }) => (
                                <NumericInput
                                  id="width"
                                  suffix="cm"
                                  allowDecimals
                                  useGrouping={false}
                                  value={field.value}
                                  onValueChange={field.onChange}
                                  disabled={isReadOnly}
                                />
                              )}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label
                              htmlFor="height"
                              data-invalid={!!form.formState.errors.height || undefined}
                            >
                              Height (cm)
                            </Label>
                            <Controller
                              name="height"
                              control={form.control}
                              render={({ field }) => (
                                <NumericInput
                                  id="height"
                                  suffix="cm"
                                  allowDecimals
                                  useGrouping={false}
                                  value={field.value}
                                  onValueChange={field.onChange}
                                  disabled={isReadOnly}
                                />
                              )}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between space-x-2">
                    <Label htmlFor="no_free_shipping" className="cursor-pointer">
                      No free shipping
                    </Label>
                    <Controller
                      name="no_free_shipping"
                      control={form.control}
                      render={({ field }) => (
                        <input
                          type="checkbox"
                          id="no_free_shipping"
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                          checked={Boolean(field.value)}
                          onChange={(event) => field.onChange(event.target.checked)}
                          onBlur={field.onBlur}
                          ref={field.ref}
                          disabled={isReadOnly}
                        />
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
      {actionsPlacement === 'footer' && (
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t px-4 py-4 sm:flex-row sm:justify-end sm:px-6">
          {actionButtons}
        </div>
      )}
      {showMobileQuickActions && (
        <div className="fixed bottom-4 right-4 z-20 sm:hidden">
          <Popover open={isQuickActionOpen} onOpenChange={setIsQuickActionOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                size="icon-lg"
                className="h-12 w-12 rounded-full border border-border/60 shadow-lg"
                aria-label="Open quick actions"
              >
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" side="top" className="w-56 p-2">
              <div className="space-y-1">
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={handleBack}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Back
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={requestDiscard}
                  disabled={!canDiscard || isSubmitting}
                >
                  <RotateCcw className="h-4 w-4" />
                  Discard
                </Button>
                <Button
                  type="button"
                  className="w-full justify-start"
                  disabled={isSubmitting}
                  onClick={handleQuickSubmit}
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {mode === 'create' ? 'Save Product' : 'Update Product'}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      )}
      <CreateCategoryModal
        open={isCategoryModalOpen}
        onOpenChange={setIsCategoryModalOpen}
        onSuccess={(id: string) => {
          form.setValue('category_id', id, { shouldDirty: true, shouldValidate: true });
        }}
      />
      <CreateBrandModal
        open={isBrandModalOpen}
        onOpenChange={setIsBrandModalOpen}
        onSuccess={(id: string) => {
          form.setValue('brand_id', id, { shouldDirty: true, shouldValidate: true });
        }}
      />
      <CreateTaxCategoryModal
        open={isTaxCategoryModalOpen}
        onOpenChange={setIsTaxCategoryModalOpen}
        onSuccess={(id: string) => {
          form.setValue('tax_category_id', id, { shouldDirty: true, shouldValidate: true });
        }}
      />
    </>
  );
}
