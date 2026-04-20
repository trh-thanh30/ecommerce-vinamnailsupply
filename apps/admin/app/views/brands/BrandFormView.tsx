'use client';

import { useBrand, useCreateBrand, useUpdateBrand } from '@/app/features/brands/hooks/use-brands';
import { brandSchema, type BrandFormData } from '@/app/schema/brand.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ChevronLeft, Loader2, MoreHorizontal, RotateCcw, Save } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse bg-muted rounded-md" />,
});

interface BrandFormViewProps {
  id?: string;
  isEdit?: boolean;
}

export function BrandFormView({ id, isEdit }: BrandFormViewProps) {
  const router = useRouter();
  const toast = useToast();

  const { data: brand, isLoading: isFetching } = useBrand(id as string);
  const createBrand = useCreateBrand();
  const updateBrand = useUpdateBrand(id as string);
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);

  const defaultFormValues = useMemo<BrandFormData>(
    () => ({
      name: brand?.name || '',
      slug: brand?.slug || '',
      description: brand?.description || '',
      logo_url: brand?.logo_url || '',
      status: brand?.status || 'ACTIVE',
    }),
    [brand],
  );

  const form = useForm<BrandFormData>({
    resolver: zodResolver(brandSchema),
    defaultValues: defaultFormValues,
  });

  useEffect(() => {
    if (brand && isEdit) {
      form.reset(defaultFormValues);
    }
  }, [brand, defaultFormValues, isEdit, form]);

  const onSubmit = async (data: BrandFormData) => {
    try {
      if (isEdit && id) {
        await updateBrand.mutateAsync(data);
        toast.success('Brand updated successfully');
      } else {
        await createBrand.mutateAsync(data);
        toast.success('Brand created successfully');
      }
      router.push('/brands');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save brand');
      console.error('Failed to save brand:', error);
    }
  };

  const isPending = createBrand.isPending || updateBrand.isPending;

  const handleBack = () => {
    setIsQuickActionOpen(false);
    router.back();
  };

  const handleDiscard = () => {
    form.reset(defaultFormValues);
    setIsQuickActionOpen(false);
  };

  const handleQuickSubmit = () => {
    setIsQuickActionOpen(false);
    void form.handleSubmit(onSubmit)();
  };

  if (isEdit && isFetching) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="mx-auto max-w-6xl space-y-4 pb-10 sm:space-y-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link href="/brands">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 cursor-pointer"
              type="button"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
            {isEdit ? 'Edit Brand' : 'Create Brand'}
          </h2>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Link href="/brands">
            <Button
              variant="outline"
              type="button"
              disabled={isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="w-full cursor-pointer sm:w-auto">
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            {isEdit ? 'Update Brand' : 'Save Brand'}
          </Button>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>The essential details of your brand.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Brand Name *</Label>
                <Input
                  id="name"
                  placeholder="Nike, Adidas, etc."
                  {...form.register('name')}
                  aria-invalid={!!form.formState.errors.name}
                />
                {form.formState.errors.name && (
                  <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Slug (Optional)</Label>
                <Input id="slug" placeholder="nike" {...form.register('slug')} />
                <p className="text-xs text-muted-foreground">
                  Leave empty to automatically generate from name.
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
                      placeholder="Write something about the brand..."
                      minHeight={200}
                    />
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Status & Media</CardTitle>
              <CardDescription>Brand availability and identity.</CardDescription>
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
                      value={field.value}
                    >
                      <SelectTrigger id="status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Active</SelectItem>
                        <SelectItem value="INACTIVE">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* <div className="space-y-2">
                <Label htmlFor="logo_url">Logo URL</Label>
                <Input
                  id="logo_url"
                  placeholder="https://example.com/logo.png"
                  {...form.register('logo_url')}
                />
              </div>

              {form.watch('logo_url') && (
                <div className="mt-2 flex justify-center p-4 border rounded-md bg-muted/50 overflow-hidden relative min-h-32">
                  <img
                    src={form.watch('logo_url')}
                    alt="Logo Preview"
                    className="max-h-32 object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://placehold.co/200x200?text=Invalid+Image';
                    }}
                  />
                </div>
              )} */}
            </CardContent>
          </Card>
        </div>
      </div>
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
                disabled={isPending}
                onClick={handleQuickSubmit}
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isEdit ? 'Update Brand' : 'Save Brand'}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </form>
  );
}
