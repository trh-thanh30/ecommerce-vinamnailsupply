'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { CreateCategoryModal } from '@/app/features/categories/components/CreateCategoryModal';
import { CategoryBannerField } from '@/app/features/categories/components/CategoryBannerField';
import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { CategoryProductsList } from '@/app/views/categories/CategoryProductsList';
import {
  useCreateCategory,
  useUpdateCategory,
} from '@/app/features/categories/hooks/use-categories';
import { categorySchema, type CategoryFormValues } from '@/app/schema/category.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import {
  ChevronLeft,
  Image as ImageIcon,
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
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse bg-muted rounded-md" />,
});

interface CategoryFormViewProps {
  categoryId?: string;
  initialData?: Partial<CategoryFormValues>;
  mode?: 'create' | 'edit';
}

export function CategoryFormView({
  categoryId,
  initialData,
  mode = 'create',
}: CategoryFormViewProps) {
  const router = useRouter();
  const toast = useToast();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory(categoryId ?? '');
  const uploadCategoryImage = useUploadAsset({ showSuccessToast: false });

  const isSubmitting =
    createCategory.isPending || updateCategory.isPending || uploadCategoryImage.isPending;

  const [open, setOpen] = useState<boolean>(false);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initialData?.image_url || null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const defaultFormValues = useMemo<CategoryFormValues>(
    () => ({
      name: initialData?.name || '',
      description: initialData?.description || '',
      image_url: initialData?.image_url || '',
      banner_url: initialData?.banner_url || '',
      parent_id: initialData?.parent_id || null,
      child_ids: (initialData as CategoryFormValues)?.child_ids || [],
      is_active: initialData?.is_active ?? true,
    }),
    [initialData],
  );

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaultFormValues,
  });

  useEffect(() => {
    setImageFile(null);
    setImagePreview(initialData?.image_url || null);
  }, [initialData?.image_url]);

  useEffect(() => {
    setBannerFile(null);
  }, [initialData?.banner_url]);

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleImageFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(selectedFile);
    setImagePreview(URL.createObjectURL(selectedFile));
    form.setValue('image_url', '', { shouldDirty: true });
    event.target.value = '';
    toast.success('Thumbnail selected. Save the category to apply.');
  };

  const clearImage = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(null);
    form.setValue('image_url', '', { shouldDirty: true });
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const onSubmit = async (data: CategoryFormValues) => {
    let imageUrl: string | null | undefined = imagePreview
      ? data.image_url?.trim() || undefined
      : null;

    if (imageFile) {
      try {
        const uploaded = await uploadCategoryImage.mutateAsync({
          file: imageFile,
          params: { type: 'IMAGE', folder: 'categories' },
        });
        imageUrl = uploaded.data?.url || imageUrl;
      } catch {
        return;
      }
    }

    let bannerUrl = data.banner_url?.trim() || null;
    if (bannerFile) {
      try {
        const uploaded = await uploadCategoryImage.mutateAsync({
          file: bannerFile,
          params: { type: 'IMAGE', folder: 'categories/banners' },
        });
        if (!uploaded.data?.url) {
          toast.error('Failed to upload category banner');
          return;
        }
        bannerUrl = uploaded.data.url;
      } catch {
        return;
      }
    }

    const payload = {
      ...data,
      image_url: imageUrl,
      banner_url: bannerUrl,
      is_active: !!data.is_active,
    };

    if (mode === 'edit' && categoryId) {
      updateCategory.mutate(payload, {
        onSuccess: () => {
          toast.success('Category updated successfully');
          router.push('/categories');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to update category');
        },
      });
    } else {
      createCategory.mutate(payload, {
        onSuccess: () => {
          toast.success('Category created successfully');
          router.push('/categories');
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to create category');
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
    setBannerFile(null);
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview(initialData?.image_url || null);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
    setIsQuickActionOpen(false);
  };

  const handleQuickSubmit = () => {
    setIsQuickActionOpen(false);
    void form.handleSubmit(onSubmit)();
  };

  return (
    <>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mx-auto max-w-4xl space-y-4 pb-10 sm:space-y-6"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
            >
              <Link href="/categories">
                <ChevronLeft className="h-4 w-4" />
                Back to categories
              </Link>
            </Button>
            <h2 className="w-full min-w-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">
              {mode === 'create' ? 'Add Category' : 'Edit Category'}
            </h2>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="w-full cursor-pointer sm:w-auto"
              type="button"
              onClick={() => router.push('/categories')}
            >
              Discard
            </Button>
            <Button
              className="w-full cursor-pointer sm:w-auto"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === 'create' ? 'Save Category' : 'Update Category'}
            </Button>
          </div>
        </div>

        <div className="grid min-w-0 gap-6">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>General Information</CardTitle>
              <CardDescription>Enter the basic category details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2 w-full">
                <Label htmlFor="name" data-invalid={!!form.formState.errors.name || undefined}>
                  Category Name *
                </Label>
                <Input
                  className="w-full"
                  id="name"
                  placeholder="e.g. Clothing, Electronics"
                  aria-invalid={!!form.formState.errors.name}
                  {...form.register('name')}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="category_image">Category Thumbnail</Label>
                <p className="text-xs text-muted-foreground">
                  Shown on category cards and category listings.
                </p>
                <div>
                  {imagePreview ? (
                    <div className="w-full overflow-hidden rounded-lg border bg-background">
                      <div className="relative aspect-square w-full bg-surface-subtle">
                        <Image
                          src={imagePreview}
                          alt="Category thumbnail preview"
                          fill
                          className="object-contain"
                          unoptimized
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2 border-t p-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-10 px-3"
                          onClick={() => imageInputRef.current?.click()}
                        >
                          Change thumbnail
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="destructive"
                          className="h-10 w-10"
                          aria-label="Remove category thumbnail"
                          onClick={() => {
                            clearImage();
                            toast.error('Thumbnail removed. Save the category to apply.');
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="flex min-h-40 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-muted-foreground/30 bg-surface-subtle px-4 py-6 text-center"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <span className="text-sm font-medium">Choose thumbnail image</span>
                      <span className="text-xs text-muted-foreground">PNG, JPG, WebP</span>
                    </button>
                  )}
                  <input
                    id="category_image"
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageFileChange}
                  />
                </div>
                {imageFile && (
                  <div className="flex items-center gap-2 rounded-md border bg-surface-subtle px-3 py-2 text-xs">
                    <ImageIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">{imageFile.name}</span>
                    <span className="text-muted-foreground">
                      {(imageFile.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                )}
              </div>
              <Controller
                name="banner_url"
                control={form.control}
                render={({ field }) => (
                  <CategoryBannerField
                    value={field.value || ''}
                    file={bannerFile}
                    disabled={isSubmitting}
                    onFileChange={(file) => {
                      setBannerFile(file);
                      if (!file) field.onChange('');
                    }}
                  />
                )}
              />
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="child_ids">Child Categories</Label>
                  {mode === 'edit' && categoryId && (
                    <Button
                      onClick={() => setOpen(true)}
                      variant="outline"
                      size="icon-sm"
                      className="h-8 w-8 shrink-0 hover:cursor-pointer"
                      type="button"
                    >
                      <Plus size={20} />
                    </Button>
                  )}
                </div>
                <Controller
                  name="child_ids"
                  control={form.control}
                  render={({ field }) => (
                    <CategoryMultiSelect
                      value={field.value}
                      onChange={field.onChange}
                      excludeId={categoryId}
                      placeholder="Search and select subcategories..."
                    />
                  )}
                />
                <p className="text-[10px] text-muted-foreground">
                  Selected categories will be moved under this category.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Controller
                  name="description"
                  control={form.control}
                  render={({ field }) => (
                    <RichTextEditor
                      value={field.value || ''}
                      onChange={field.onChange}
                      placeholder="A brief summary of the category..."
                      minHeight={200}
                    />
                  )}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="is_active"
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  {...form.register('is_active')}
                />
                <Label htmlFor="is_active" className="cursor-pointer">
                  Active Category
                </Label>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
      {mode === 'edit' && categoryId && <CategoryProductsList categoryId={categoryId} />}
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
                onClick={handleDiscard}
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
                {mode === 'create' ? 'Save Category' : 'Update Category'}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <CreateCategoryModal open={open} onOpenChange={() => setOpen(false)} />
    </>
  );
}
