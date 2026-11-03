'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import { useUploadStorefrontHeroBannerImage } from '@/app/features/settings/hooks/use-settings';
import { DEFAULT_STOREFRONT_CAMPAIGN_BANNERS, type StorefrontCampaignBanner } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Skeleton } from '@repo/ui/skeleton';
import { ImageIcon, Loader2, Save, Upload, X } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toPreviewImageSrc } from './use-storefront-banner-form';

interface StorefrontCampaignBannerFormProps {
  banners?: StorefrontCampaignBanner[];
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (banners: StorefrontCampaignBanner[]) => Promise<void> | void;
}

const CAMPAIGN_BANNER_COUNT = 2;

function normalizeCampaignSlots(banners?: StorefrontCampaignBanner[]) {
  return Array.from({ length: CAMPAIGN_BANNER_COUNT }, (_, index) => {
    const defaultBanner = DEFAULT_STOREFRONT_CAMPAIGN_BANNERS[index]!;
    const savedBanner = banners?.[index];

    return {
      ...defaultBanner,
      ...savedBanner,
      id: savedBanner?.id || defaultBanner.id,
    };
  });
}

export function StorefrontCampaignBannerForm({
  banners,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontCampaignBannerFormProps) {
  const uploadBanner = useUploadStorefrontHeroBannerImage();
  const [items, setItems] = useState<StorefrontCampaignBanner[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const disabled = isLoading || isPending || uploadBanner.isPending;

  useEffect(() => {
    setItems(normalizeCampaignSlots(banners));
  }, [banners]);

  const updateItem = <K extends keyof StorefrontCampaignBanner>(
    index: number,
    key: K,
    value: StorefrontCampaignBanner[K],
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
        id: item.id || `campaign_${index + 1}`,
        image_url: item.image_url.trim(),
        alt_text: item.alt_text.trim() || `Campaign banner ${index + 1}`,
        href: item.href.trim() || '#',
      }))
      .slice(0, CAMPAIGN_BANNER_COUNT);

    if (normalizedItems.some((item) => !item.image_url)) {
      setSubmitError('Campaign banners require exactly 2 images before saving.');
      return;
    }

    setSubmitError(null);
    await onSubmit(normalizedItems);
  };

  useUnsavedChangesGuard({
    isDirty: JSON.stringify(items) !== JSON.stringify(normalizeCampaignSlots(banners)),
    isSubmitting: isPending || uploadBanner.isPending,
  });

  const handleSave = useFormSave(
    JSON.stringify(items) !== JSON.stringify(normalizeCampaignSlots(banners)),
    disabled,
    handleSubmit,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-medium">Campaign Banners</CardTitle>
        <CardDescription>
          Manage the fixed two-column promotional banners shown between homepage product sections.
          Both image slots are required.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-4">
            {items.map((banner, index) => (
              <div key={banner.id || index} className="rounded-lg border bg-background p-4">
                <div className="mb-4 space-y-2">
                  <p className="text-sm font-semibold">Campaign {index + 1}</p>
                  <div className="space-y-0.5 text-xs text-muted-foreground">
                    <p>Recommended size: 1600 x 700px (16:7).</p>
                    <p>
                      Appears as one of two promo tiles on desktop and stacked on small screens.
                    </p>
                    <p>Keep the main content centered because tiles may crop slightly.</p>
                  </div>
                </div>

                <CampaignImageField
                  id={`campaign-banner-${index}`}
                  value={banner.image_url}
                  disabled={disabled}
                  onFileChange={(file) => handleUpload(index, file)}
                  onUrlChange={(value) => updateItem(index, 'image_url', value)}
                  onClear={() => updateItem(index, 'image_url', '')}
                />

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`campaign-alt-${index}`}>Alt text</Label>
                    <Input
                      id={`campaign-alt-${index}`}
                      disabled={disabled}
                      value={banner.alt_text}
                      maxLength={160}
                      onChange={(event) => updateItem(index, 'alt_text', event.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`campaign-link-${index}`}>Link</Label>
                    <Input
                      id={`campaign-link-${index}`}
                      disabled={disabled}
                      value={banner.href}
                      maxLength={500}
                      placeholder="/sale"
                      onChange={(event) => updateItem(index, 'href', event.target.value)}
                    />
                  </div>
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
              Save Campaigns
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function CampaignImageField({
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
      <div className="relative flex aspect-[16/7] items-center justify-center overflow-hidden rounded-md border bg-surface-subtle">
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
              alt="Campaign banner preview"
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
              aria-label="Remove campaign image"
            >
              <X className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <ImageIcon className="h-6 w-6" />
            <span className="text-center text-xs font-medium">
              Recommended size: 1600 x 700px (16:7)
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
