'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import { useUploadStorefrontHeroBannerImage } from '@/app/features/settings/hooks/use-settings';
import { DEFAULT_STOREFRONT_MINI_BANNERS, type StorefrontMiniBanner } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Skeleton } from '@repo/ui/skeleton';
import { ImageIcon, Loader2, Save, Upload, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toPreviewImageSrc } from './use-storefront-banner-form';

interface StorefrontMiniBannerFormProps {
  banners?: StorefrontMiniBanner[];
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (banners: StorefrontMiniBanner[]) => Promise<void> | void;
}

const MINI_BANNER_COUNT = 3;

function normalizeMiniSlots(banners?: StorefrontMiniBanner[]) {
  return Array.from({ length: MINI_BANNER_COUNT }, (_, index) => {
    const defaultBanner = DEFAULT_STOREFRONT_MINI_BANNERS[index]!;
    const savedBanner = banners?.[index];

    return {
      ...defaultBanner,
      ...savedBanner,
      id: savedBanner?.id || defaultBanner.id,
    };
  });
}

export function StorefrontMiniBannerForm({
  banners,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontMiniBannerFormProps) {
  const uploadBanner = useUploadStorefrontHeroBannerImage();
  const [items, setItems] = useState<StorefrontMiniBanner[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const disabled = isLoading || isPending || uploadBanner.isPending;

  useEffect(() => {
    setItems(normalizeMiniSlots(banners));
  }, [banners]);

  const updateItem = <K extends keyof StorefrontMiniBanner>(
    index: number,
    key: K,
    value: StorefrontMiniBanner[K],
  ) => {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, [key]: value } : item)),
    );
  };

  const handleUpload = async (index: number, file: File | null) => {
    if (!file) return;

    const uploaded = await uploadBanner.mutateAsync(file);
    if (uploaded.url) {
      updateItem(index, 'image_url', uploaded.url);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedItems = items
      .map((item, index) => ({
        ...item,
        id: item.id || `mini_${index + 1}`,
        image_url: item.image_url.trim(),
        title: item.title.trim() || `Mini banner ${index + 1}`,
        description: item.description.trim(),
        href: item.href.trim() || '#',
      }))
      .slice(0, MINI_BANNER_COUNT);

    if (normalizedItems.some((item) => !item.image_url)) {
      setSubmitError('Mini banners require exactly 3 images before saving.');
      return;
    }

    setSubmitError(null);
    await onSubmit(normalizedItems);
  };

  useUnsavedChangesGuard({
    isDirty: JSON.stringify(items) !== JSON.stringify(normalizeMiniSlots(banners)),
    isSubmitting: isPending || uploadBanner.isPending,
  });

  const handleSave = useFormSave(
    JSON.stringify(items) !== JSON.stringify(normalizeMiniSlots(banners)),
    disabled,
    handleSubmit,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-medium">Mini Banners</CardTitle>
        <CardDescription>
          Manage the fixed three promotional banners shown near the bottom of the homepage. All
          image slots are required.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-4">
            {items.map((banner, index) => (
              <div key={banner.id || index} className="rounded-lg border bg-background p-4">
                <div className="mb-4">
                  <p className="text-sm font-semibold">Mini banner {index + 1}</p>
                  <div className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    <p>Recommended size: 1200 x 675px (16:9).</p>
                    <p>Shown as one of three compact promo tiles.</p>
                    <p>
                      Keep text short and centered because title and description overlay the image.
                    </p>
                  </div>
                </div>

                <MiniImageField
                  id={`mini-banner-${index}`}
                  value={banner.image_url}
                  disabled={disabled}
                  onFileChange={(file) => handleUpload(index, file)}
                  onUrlChange={(value) => updateItem(index, 'image_url', value)}
                  onClear={() => updateItem(index, 'image_url', '')}
                />

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`mini-title-${index}`}>Title</Label>
                    <Input
                      id={`mini-title-${index}`}
                      disabled={disabled}
                      value={banner.title}
                      maxLength={160}
                      onChange={(event) => updateItem(index, 'title', event.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`mini-link-${index}`}>Link</Label>
                    <Input
                      id={`mini-link-${index}`}
                      disabled={disabled}
                      value={banner.href}
                      maxLength={500}
                      placeholder="/sale"
                      onChange={(event) => updateItem(index, 'href', event.target.value)}
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <Label htmlFor={`mini-description-${index}`}>Description</Label>
                  <Input
                    id={`mini-description-${index}`}
                    disabled={disabled}
                    value={banner.description}
                    maxLength={300}
                    onChange={(event) => updateItem(index, 'description', event.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>

          {submitError && <p className="text-sm font-medium text-destructive">{submitError}</p>}

          <div className="flex justify-end">
            <Button type="submit" disabled={disabled}>
              {isPending || uploadBanner.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Mini Banners
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function MiniImageField({
  disabled,
  id,
  onFileChange,
  onUrlChange,
  onClear,
  value,
}: {
  disabled: boolean;
  id: string;
  onFileChange: (file: File | null) => void;
  onUrlChange: (value: string) => void;
  onClear: () => void;
  value: string;
}) {
  const [isImageLoading, setIsImageLoading] = useState(Boolean(value));

  useEffect(() => {
    setIsImageLoading(Boolean(value));
  }, [value]);

  return (
    <div className="grid gap-3 rounded-md border bg-background p-3">
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-md border bg-surface-subtle">
        {value ? (
          <>
            {isImageLoading && (
              <div className="absolute inset-0 z-10 bg-background">
                <Skeleton className="h-full w-full rounded-none" />
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={toPreviewImageSrc(value)}
              alt="Mini banner preview"
              className={`h-full w-full object-cover transition-opacity duration-200 ${
                isImageLoading ? 'opacity-0' : 'opacity-100'
              }`}
              onLoad={() => setIsImageLoading(false)}
              onError={() => setIsImageLoading(false)}
            />
            <Button
              type="button"
              variant="secondary"
              size="icon"
              disabled={disabled}
              className="absolute right-2 top-2 h-8 w-8"
              onClick={onClear}
              aria-label="Remove mini banner image"
            >
              <X className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="h-6 w-6" />
            <span className="text-center text-xs font-medium">
              Required size guide: 1200 x 675px (16:9)
            </span>
          </div>
        )}
      </div>
      <Input
        disabled={disabled}
        value={value}
        onChange={(event) => onUrlChange(event.target.value)}
        placeholder="Image URL"
      />
      <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted">
        <Upload className="h-4 w-4" />
        Upload banner
        <input
          id={id}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={disabled}
          onChange={(event) => {
            onFileChange(event.target.files?.[0] ?? null);
            event.currentTarget.value = '';
          }}
        />
      </label>
    </div>
  );
}
