'use client';

import { useUploadStorefrontHeroBannerImage } from '@/app/features/settings/hooks/use-settings';
import { type StorefrontHeroBanner } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ImageIcon, Loader2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import Image from 'next/image';
import { type FormEvent } from 'react';
import { useEffect, useState } from 'react';

const emptyBanner = (index: number): StorefrontHeroBanner => ({
  id:
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `banner_${Date.now()}_${index}`,
  desktop_image_url: '',
  mobile_image_url: '',
  alt_text: `Storefront banner ${index + 1}`,
  is_active: true,
});

interface StorefrontBannerFormProps {
  banners?: StorefrontHeroBanner[];
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (banners: StorefrontHeroBanner[]) => Promise<void> | void;
}

export function StorefrontBannerForm({
  banners,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontBannerFormProps) {
  const uploadBanner = useUploadStorefrontHeroBannerImage();
  const [items, setItems] = useState<StorefrontHeroBanner[]>([]);
  const disabled = isLoading || isPending || uploadBanner.isPending;

  useEffect(() => {
    setItems(banners?.length ? banners : [emptyBanner(0)]);
  }, [banners]);

  const updateItem = <K extends keyof StorefrontHeroBanner>(
    index: number,
    key: K,
    value: StorefrontHeroBanner[K],
  ) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [key]: value,
            }
          : item,
      ),
    );
  };

  const addBanner = () => {
    setItems((current) => [...current, emptyBanner(current.length)]);
  };

  const removeBanner = (index: number) => {
    setItems((current) =>
      current.length > 1 ? current.filter((_, itemIndex) => itemIndex !== index) : current,
    );
  };

  const handleUpload = async (
    index: number,
    key: 'desktop_image_url' | 'mobile_image_url',
    file: File | null,
  ) => {
    if (!file) return;

    const uploaded = await uploadBanner.mutateAsync(file);

    const uploadedUrl = uploaded.url;
    if (uploadedUrl) {
      updateItem(index, key, uploadedUrl);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit(
      items
        .map((item, index) => ({
          ...item,
          id: item.id || `banner_${index + 1}`,
          alt_text: item.alt_text.trim() || `Storefront banner ${index + 1}`,
          desktop_image_url: item.desktop_image_url.trim(),
          mobile_image_url: item.mobile_image_url.trim(),
        }))
        .filter((item) => item.desktop_image_url || item.mobile_image_url),
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl font-medium">
          Homepage Banner
        </CardTitle>
        <CardDescription>
          Upload and manage client storefront hero banners from this setting page.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-4">
            {items.map((banner, index) => (
              <div key={banner.id || index} className="rounded-lg border bg-muted/10 p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Banner {index + 1}</p>
                    <p className="text-xs text-muted-foreground">
                      Desktop and mobile images are uploaded as thumbnail assets.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled || items.length <= 1}
                    onClick={() => removeBanner(index)}
                    aria-label="Remove banner"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <BannerImageField
                    id={`desktop-banner-${index}`}
                    label="Desktop banner"
                    value={banner.desktop_image_url}
                    disabled={disabled}
                    ratioLabel="Recommended wide image"
                    onFileChange={(file) => handleUpload(index, 'desktop_image_url', file)}
                    onUrlChange={(value) => updateItem(index, 'desktop_image_url', value)}
                    onClear={() => updateItem(index, 'desktop_image_url', '')}
                  />
                  <BannerImageField
                    id={`mobile-banner-${index}`}
                    label="Mobile banner"
                    value={banner.mobile_image_url}
                    disabled={disabled}
                    ratioLabel="Recommended portrait/mobile image"
                    onFileChange={(file) => handleUpload(index, 'mobile_image_url', file)}
                    onUrlChange={(value) => updateItem(index, 'mobile_image_url', value)}
                    onClear={() => updateItem(index, 'mobile_image_url', '')}
                  />
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
                  <div className="space-y-2">
                    <Label htmlFor={`banner-alt-${index}`}>Alt text</Label>
                    <Input
                      id={`banner-alt-${index}`}
                      disabled={disabled}
                      value={banner.alt_text}
                      maxLength={160}
                      onChange={(event) => updateItem(index, 'alt_text', event.target.value)}
                    />
                  </div>
                  <label className="flex h-10 items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      disabled={disabled}
                      checked={banner.is_active}
                      onChange={(event) => updateItem(index, 'is_active', event.target.checked)}
                    />
                    Active
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button type="button" variant="outline" disabled={disabled} onClick={addBanner}>
              <Plus className="mr-2 h-4 w-4" />
              Add Banner
            </Button>
            <Button type="submit" disabled={disabled}>
              {isPending || uploadBanner.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Save Banners
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function BannerImageField({
  disabled,
  id,
  label,
  onFileChange,
  onUrlChange,
  onClear,
  ratioLabel,
  value,
}: {
  disabled: boolean;
  id: string;
  label: string;
  onFileChange: (file: File | null) => void;
  onUrlChange: (value: string) => void;
  onClear: () => void;
  ratioLabel: string;
  value: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="grid gap-3 rounded-md border bg-background p-3">
        <div className="relative flex aspect-[16/7] items-center justify-center overflow-hidden rounded-md border bg-muted/20">
          {value ? (
            <>
              <Image src={value} alt={label} fill unoptimized className="object-cover" />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                disabled={disabled}
                className="absolute right-2 top-2 h-8 w-8"
                onClick={onClear}
                aria-label={`Remove ${label}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <ImageIcon className="h-6 w-6" />
              <span className="text-xs font-medium text-center">{ratioLabel}</span>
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
    </div>
  );
}
