'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import { useUploadStorefrontHeroBannerImage } from '@/app/features/settings/hooks/use-settings';
import { DEFAULT_STOREFRONT_HERO_BANNERS, type StorefrontHeroBanner } from '@repo/shared';
import { type FormEvent, useEffect, useState } from 'react';

const STOREFRONT_URL = process.env.NEXT_PUBLIC_STOREFRONT_URL ?? 'http://localhost:3001';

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

interface UseStorefrontBannerFormOptions {
  banners?: StorefrontHeroBanner[];
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (banners: StorefrontHeroBanner[]) => Promise<void> | void;
}

export function useStorefrontBannerForm({
  banners,
  isLoading,
  isPending,
  onSubmit,
}: UseStorefrontBannerFormOptions) {
  const uploadBanner = useUploadStorefrontHeroBannerImage();
  const [items, setItems] = useState<StorefrontHeroBanner[]>([]);
  const disabled = isLoading || isPending || uploadBanner.isPending;

  useEffect(() => {
    setItems(banners?.length ? banners : DEFAULT_STOREFRONT_HERO_BANNERS);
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

  useUnsavedChangesGuard({
    isDirty:
      JSON.stringify(items) !==
      JSON.stringify(banners?.length ? banners : DEFAULT_STOREFRONT_HERO_BANNERS),
    isSubmitting: isPending || uploadBanner.isPending,
  });

  const handleSave = useFormSave(
    JSON.stringify(items) !==
      JSON.stringify(banners?.length ? banners : DEFAULT_STOREFRONT_HERO_BANNERS),
    disabled,
    handleSubmit,
  );

  return {
    addBanner,
    disabled,
    handleSubmit: handleSave,
    handleUpload,
    isUploading: uploadBanner.isPending,
    items,
    removeBanner,
    updateItem,
  };
}

export function toPreviewImageSrc(value: string) {
  if (!value.startsWith('/')) {
    return value;
  }

  return `${STOREFRONT_URL.replace(/\/$/, '')}${value}`;
}
