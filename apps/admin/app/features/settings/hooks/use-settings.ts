import type { UpdateInvoiceSettingPayload } from '@repo/shared';
import type { CreateHomepageProductSectionPayload } from '@repo/shared';
import type { UpdateHomepageProductSectionPayload } from '@repo/shared';
import type { ReplaceHomepageProductSectionPinsPayload } from '@repo/shared';
import type { ReorderHomepageProductSectionsPayload } from '@repo/shared';
import type { UpdateHomepageProductSectionSourcePayload } from '@repo/shared';
import type { PreviewHomepageProductSectionPayload } from '@repo/shared';
import type { SaveStorefrontHomepagePayload } from '@repo/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsApi, settingsKeys } from '../api/settings.api';

export function useStorefrontSetting() {
  return useQuery({
    queryKey: settingsKeys.storefront(),
    queryFn: settingsApi.getStorefrontSetting,
  });
}

export function useUpdateStorefrontSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.updateStorefrontSetting,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useSaveStorefrontHomepage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: SaveStorefrontHomepagePayload) =>
      settingsApi.saveStorefrontHomepage(payload),
    onSuccess: (setting) => {
      queryClient.setQueryData(settingsKeys.storefront(), setting);
    },
  });
}

export function useUpdateHomepageProductSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateHomepageProductSectionPayload }) =>
      settingsApi.updateHomepageProductSection(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useCreateHomepageProductSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateHomepageProductSectionPayload) =>
      settingsApi.createHomepageProductSection(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function usePreviewHomepageProductSection() {
  return useMutation({
    mutationFn: (payload: PreviewHomepageProductSectionPayload) =>
      settingsApi.previewHomepageProductSection(payload),
  });
}

export function useDeleteHomepageProductSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.deleteHomepageProductSection,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useReorderHomepageProductSections() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: ReorderHomepageProductSectionsPayload) =>
      settingsApi.reorderHomepageProductSections(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useReplaceHomepageProductSectionPins() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: ReplaceHomepageProductSectionPinsPayload;
    }) => settingsApi.replaceHomepageProductSectionPins(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useUpdateHomepageProductSectionSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateHomepageProductSectionSourcePayload;
    }) => settingsApi.updateHomepageProductSectionSource(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useUpdateStorefrontHeroBanners() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.updateStorefrontHeroBanners,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefrontBanners() });
    },
  });
}

export function useUploadStorefrontHeroBannerImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.uploadStorefrontHeroBannerImage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.storefront() });
    },
  });
}

export function useInvoiceSetting() {
  return useQuery({
    queryKey: settingsKeys.invoice(),
    queryFn: settingsApi.getInvoiceSetting,
  });
}

export function useUpdateInvoiceSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.updateInvoiceSetting,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.invoice() });
    },
  });
}

export function useInvoicePreview(payload: UpdateInvoiceSettingPayload) {
  return useQuery({
    queryKey: settingsKeys.invoicePreview(payload),
    queryFn: () => settingsApi.previewInvoiceSetting(payload),
    staleTime: 30_000,
  });
}

export function useLoyaltySetting() {
  return useQuery({
    queryKey: settingsKeys.loyalty(),
    queryFn: settingsApi.getLoyaltySetting,
  });
}

export function useUpdateLoyaltySetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: settingsApi.updateLoyaltySetting,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.loyalty() });
    },
  });
}
