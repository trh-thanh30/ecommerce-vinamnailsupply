'use client';

import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
} from '@/app/features/categories/hooks/use-categories';
import { categorySchema, type CategoryFormValues } from '@/app/schema/category.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { Category, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';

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

  const { data: categoriesData } = useCategories({ limit: 100 });
  const allCategories = categoriesData?.data ?? [];

  const isSubmitting = createCategory.isPending || updateCategory.isPending;

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      parent_id: initialData?.parent_id || null,
      is_active: initialData?.is_active ?? true,
    },
  });

  const onSubmit = (data: CategoryFormValues) => {
    const payload = {
      ...data,
      parent_id: data.parent_id === 'none' ? null : data.parent_id,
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
          <CardContent className="space-y-4">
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

            {/* <div className="space-y-2">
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
                </div> */}

            <div className="space-y-2">
              <Label htmlFor="parent_id">Parent Category</Label>
              <Controller
                name="parent_id"
                control={form.control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} defaultValue={field.value || 'none'}>
                    <SelectTrigger id="parent_id">
                      <SelectValue placeholder="None (Top Level)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None (Top Level)</SelectItem>
                      {allCategories
                        .filter((cat: Category) => cat.id !== categoryId)
                        .map((cat: Category) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                className="flex min-h-30 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                placeholder="A brief summary of the category..."
                {...form.register('description')}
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
  );
}
