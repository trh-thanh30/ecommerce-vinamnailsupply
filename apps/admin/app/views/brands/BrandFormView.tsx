'use client';

import { useBrand, useCreateBrand, useUpdateBrand } from '@/app/features/brands/hooks/use-brands';
import { brandSchema, type BrandFormData } from '@/app/schema/brand.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ChevronLeft, Loader2, Save } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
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

  const form = useForm<BrandFormData>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      logo_url: '',
      status: 'ACTIVE',
    },
  });

  useEffect(() => {
    if (brand && isEdit) {
      form.reset({
        name: brand.name,
        slug: brand.slug,
        description: brand.description || '',
        logo_url: brand.logo_url || '',
        status: brand.status,
      });
    }
  }, [brand, isEdit, form]);

  console.log(brand);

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

  if (isEdit && isFetching) {
    return (
      <div className="flex h-100 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex-1 space-y-4 p-4 md:p-8 pt-6 max-w-6xl mx-auto"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/brands">
            <Button variant="ghost" size="icon" className="h-8 w-8 cursor-pointer" type="button">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-3xl font-bold tracking-tight">
            {isEdit ? 'Edit Brand' : 'Create Brand'}
          </h2>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/brands">
            <Button variant="outline" type="button" disabled={isPending}>
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="cursor-pointer">
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            {isEdit ? 'Update Brand' : 'Save Brand'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2 space-y-4">
          <Card>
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
          <Card>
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

              <div className="space-y-2">
                <Label htmlFor="logo_url">Logo URL</Label>
                <Input
                  id="logo_url"
                  placeholder="https://example.com/logo.png"
                  {...form.register('logo_url')}
                />
              </div>

              {form.watch('logo_url') && (
                <div className="mt-2 flex justify-center p-4 border rounded-md bg-muted/50 overflow-hidden relative min-h-32">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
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
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
