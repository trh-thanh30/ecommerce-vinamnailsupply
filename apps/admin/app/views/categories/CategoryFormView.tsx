'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { CreateCategoryModal } from '@/app/features/categories/components/CreateCategoryModal';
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
import { ChevronLeft, Loader2, Plus } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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

  const isSubmitting = createCategory.isPending || updateCategory.isPending;

  const [open, setOpen] = useState<boolean>(false);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      parent_id: initialData?.parent_id || null,
      child_ids: (initialData as CategoryFormValues)?.child_ids || [],
      is_active: initialData?.is_active ?? true,
    },
  });

  const onSubmit = (data: CategoryFormValues) => {
    const payload = {
      ...data,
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

  return (
    <>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-4xl mx-auto pb-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/categories">
              <Button variant="outline" size="icon-sm" className="h-8 w-8" type="button">
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </Link>
            <h2 className="text-2xl font-semibold tracking-tight">
              {mode === 'create' ? 'Add Category' : 'Edit Category'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="cursor-pointer"
              type="button"
              onClick={() => router.push('/categories')}
            >
              Discard
            </Button>
            <Button className="cursor-pointer" type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {mode === 'create' ? 'Save Category' : 'Update Category'}
            </Button>
          </div>
        </div>

        <div className="grid gap-6">
          <Card>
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="child_ids">Child Categories</Label>
                  {mode === 'edit' && categoryId && (
                    <Button
                      onClick={() => setOpen(true)}
                      variant="outline"
                      size="icon-sm"
                      className="h-8 w-8 hover:cursor-pointer"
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
      <CreateCategoryModal open={open} onOpenChange={() => setOpen(false)} />
    </>
  );
}
