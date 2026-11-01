'use client';

import { useDiscardConfirmation } from '@/app/components/ui/discard-button';

import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import AdminFormPageSkeleton from '@/app/components/loading/AdminFormPageSkeleton';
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
import { ChevronLeft, Loader2, MoreHorizontal, RotateCcw, Save, Upload, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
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
  const uploadBrandLogo = useUploadAsset({ showSuccessToast: false });
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(brand?.logo_url || null);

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

  useEffect(() => {
    setLogoFile(null);
    setLogoPreview(brand?.logo_url || null);
  }, [brand?.logo_url]);

  useEffect(() => {
    return () => {
      if (logoPreview?.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const handleLogoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    if (logoPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreview);
    }

    setLogoFile(selectedFile);
    setLogoPreview(URL.createObjectURL(selectedFile));
    form.setValue('logo_url', '', { shouldDirty: true });
  };

  const clearLogo = () => {
    if (logoPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(null);
    setLogoPreview(null);
    form.setValue('logo_url', '', { shouldDirty: true });
  };

  const onSubmit = async (data: BrandFormData) => {
    try {
      let logoUrl: string | undefined = logoPreview ? data.logo_url?.trim() || undefined : '';

      if (logoFile) {
        const uploaded = await uploadBrandLogo.mutateAsync({
          file: logoFile,
          params: { type: 'IMAGE', folder: 'brands' },
        });
        logoUrl = uploaded.data?.url || logoUrl;
      }

      const payload = {
        ...data,
        logo_url: logoUrl,
      };

      if (isEdit && id) {
        await updateBrand.mutateAsync(payload);
        toast.success('Brand updated successfully');
      } else {
        await createBrand.mutateAsync(payload);
        toast.success('Brand created successfully');
      }
      router.push('/brands');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save brand');
      console.error('Failed to save brand:', error);
    }
  };

  const isPending = createBrand.isPending || updateBrand.isPending || uploadBrandLogo.isPending;

  const handleBack = () => {
    setIsQuickActionOpen(false);
    router.back();
  };

  const handleDiscard = () => {
    form.reset(defaultFormValues);
    setLogoFile(null);
    setLogoPreview(defaultFormValues.logo_url || null);
    setIsQuickActionOpen(false);
  };

  const { canDiscard, requestDiscard, confirmationDialog } = useDiscardConfirmation(
    form.formState.isDirty || logoFile !== null,
    handleDiscard,
  );

  const handleQuickSubmit = () => {
    setIsQuickActionOpen(false);
    void form.handleSubmit(onSubmit)();
  };

  if (isEdit && isFetching) {
    return <AdminFormPageSkeleton />;
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="mx-auto max-w-6xl space-y-4 pb-10 sm:space-y-6"
    >
      {confirmationDialog}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link href="/brands">
              <ChevronLeft className="h-4 w-4" />
              Back to brands
            </Link>
          </Button>
          <h2 className="w-full min-w-0 truncate text-2xl font-semibold tracking-tight sm:text-3xl">
            {isEdit ? 'Edit Brand' : 'Create Brand'}
          </h2>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            variant="outline"
            type="button"
            onClick={requestDiscard}
            disabled={!canDiscard || isPending}
          >
            Discard
          </Button>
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

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Media</CardTitle>
              <CardDescription>Upload logo for your brand.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed transition-colors hover:bg-muted/50">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">Upload</span>
                  <input
                    id="brand_logo"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleLogoFileChange}
                  />
                </label>

                {logoPreview && (
                  <div className="group relative aspect-square rounded-lg bg-surface-subtle">
                    <Image
                      src={logoPreview}
                      alt="Brand logo preview"
                      fill
                      className="rounded-lg object-contain"
                      unoptimized
                    />
                    <button
                      type="button"
                      onClick={clearLogo}
                      className="absolute right-1 top-1 rounded-full bg-background/80 p-1 opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>Brand availability.</CardDescription>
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
                onClick={requestDiscard}
                disabled={!canDiscard || isPending}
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
