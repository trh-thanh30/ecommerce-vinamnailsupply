'use client';

import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { useCreateBrand } from '@/app/features/brands/hooks/use-brands';
import { brandSchema, type BrandFormData } from '@/app/schema/brand.schema';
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
import { type ChangeEvent, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-24 w-full animate-pulse bg-muted rounded-md" />,
});

interface CreateBrandModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (brandId: string) => void;
}

export function CreateBrandModal({ open, onOpenChange, onSuccess }: CreateBrandModalProps) {
  const toast = useToast();
  const createBrand = useCreateBrand();
  const uploadBrandLogo = useUploadAsset({ showSuccessToast: false });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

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
    return () => {
      if (logoPreview?.startsWith('blob:')) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const clearLogo = () => {
    if (logoPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(logoPreview);
    }
    setLogoFile(null);
    setLogoPreview(null);
    form.setValue('logo_url', '', { shouldDirty: true });
  };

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

  const handleCreate = async (data: BrandFormData) => {
    try {
      let logoUrl = data.logo_url?.trim() || undefined;

      if (logoFile) {
        const uploaded = await uploadBrandLogo.mutateAsync({
          file: logoFile,
          params: { type: 'IMAGE', folder: 'brands' },
        });
        logoUrl = uploaded.data?.url || logoUrl;
      }

      const newBrand = await createBrand.mutateAsync({
        ...data,
        logo_url: logoUrl,
      });
      toast.success('Brand created successfully');
      onSuccess?.(newBrand.id);
      onOpenChange(false);
      form.reset();
      clearLogo();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create brand');
      console.error('Failed to create brand:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-150">
        <DialogHeader>
          <DialogTitle>Create Brand</DialogTitle>
          <DialogDescription>Add a new brand to associate with your products.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="brand-name">Brand Name *</Label>
            <Input id="brand-name" placeholder="e.g. Nike" {...form.register('name')} />
            {form.formState.errors.name && (
              <p className="text-xs text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-logo">Brand Logo</Label>
            <label className="flex min-h-36 w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-muted-foreground/30 bg-surface-subtle px-4 py-5 transition-colors hover:bg-muted/20">
              {logoPreview ? (
                <div className="relative h-36 w-full overflow-hidden rounded-md border bg-background">
                  <Image
                    src={logoPreview}
                    alt="Brand logo preview"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="destructive"
                    className="absolute right-2 top-2 h-8 w-8"
                    onClick={(event) => {
                      event.preventDefault();
                      clearLogo();
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-center">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                  <span className="text-sm font-medium">Choose logo file</span>
                  <span className="text-xs text-muted-foreground">PNG, JPG, WebP</span>
                </div>
              )}
              <input
                id="brand-logo"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoFileChange}
              />
            </label>
            {logoFile && (
              <div className="flex items-center gap-2 rounded-md border bg-surface-subtle px-3 py-2 text-xs">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{logoFile.name}</span>
                <span className="text-muted-foreground">
                  {(logoFile.size / 1024).toFixed(1)} KB
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="brand-description">Description</Label>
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
            <Button type="submit" disabled={createBrand.isPending || uploadBrandLogo.isPending}>
              {(createBrand.isPending || uploadBrandLogo.isPending) && (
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
