'use client';

import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { useCreateCategory } from '@/app/features/categories/hooks/use-categories';
import { CategoryBannerField } from './CategoryBannerField';
import { categorySchema, type CategoryFormValues } from '@/app/schema/category.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Image as ImageIcon, Loader2, Upload, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-24 w-full animate-pulse bg-muted rounded-md" />,
});

interface CreateCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (categoryId: string) => void;
}

export function CreateCategoryModal({ open, onOpenChange, onSuccess }: CreateCategoryModalProps) {
  const toast = useToast();
  const createCategory = useCreateCategory();
  const uploadCategoryImage = useUploadAsset({ showSuccessToast: false });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      image_url: '',
      banner_url: '',
      description: '',
      is_active: true,
    },
  });

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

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

  const handleCreate = async (data: CategoryFormValues) => {
    let imageUrl = data.image_url?.trim() || undefined;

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

    createCategory.mutate(
      {
        ...data,
        image_url: imageUrl,
        banner_url: bannerUrl,
      },
      {
        onSuccess: (newCategory) => {
          toast.success('Category created successfully');
          onSuccess?.(newCategory.id);
          onOpenChange(false);
          form.reset();
          clearImage();
          setBannerFile(null);
        },
        onError: (error) => {
          toast.error(error?.message || 'Failed to create category');
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-200">
        <DialogHeader>
          <DialogTitle>Create Category</DialogTitle>
          <DialogDescription>Add a new category to organize your products.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="name">Category Name</Label>
            <Input id="name" placeholder="e.g. Summer Collection" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category_image">Category Thumbnail</Label>
            <p className="text-xs text-muted-foreground">
              Shown on category cards and category listings.
            </p>
            <div className="flex min-h-36 w-full flex-col items-center justify-center rounded-lg border border-dashed border-muted-foreground/30 bg-surface-subtle px-4 py-5">
              {imagePreview ? (
                <div className="relative h-36 w-full overflow-hidden rounded-md border bg-background">
                  <Image
                    src={imagePreview}
                    alt="Category thumbnail preview"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                  <div className="absolute right-2 top-2 flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 bg-background/95 px-3"
                      onClick={() => imageInputRef.current?.click()}
                    >
                      Change thumbnail
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="destructive"
                      className="h-8 w-8"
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
                  className="flex cursor-pointer flex-col items-center gap-2 text-center"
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
                disabled={createCategory.isPending || uploadCategoryImage.isPending}
                onFileChange={(file) => {
                  setBannerFile(file);
                  if (!file) field.onChange('');
                }}
              />
            )}
          />
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Controller
              name="description"
              control={form.control}
              render={({ field }) => (
                <RichTextEditor
                  value={field.value || ''}
                  onChange={field.onChange}
                  placeholder="Optional description..."
                  minHeight={120}
                />
              )}
            />
          </div>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createCategory.isPending || uploadCategoryImage.isPending}
            >
              {(createCategory.isPending || uploadCategoryImage.isPending) && (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              )}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
