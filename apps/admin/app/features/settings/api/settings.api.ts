import {
  http,
  type Asset,
  type CreateHomepageProductSectionPayload,
  type InvoiceSetting,
  type StorefrontSetting,
  type HomepageProductSection,
  type HomepageProductSectionResolution,
  type PreviewHomepageProductSectionPayload,
  type ReplaceHomepageProductSectionPinsPayload,
  type SaveStorefrontHomepagePayload,
  type ReorderHomepageProductSectionsPayload,
  type UpdateHomepageProductSectionSourcePayload,
  type UpdateHomepageProductSectionPayload,
  type UpdateInvoiceSettingPayload,
  type UpdateStorefrontSettingPayload,
} from '@repo/shared';

export const settingsKeys = {
  all: ['settings'] as const,
  invoice: () => [...settingsKeys.all, 'invoice'] as const,
  storefront: () => [...settingsKeys.all, 'storefront'] as const,
  storefrontBanners: () => [...settingsKeys.storefront(), 'banners'] as const,
  loyalty: () => [...settingsKeys.all, 'loyalty'] as const,
  invoicePreview: (payload: UpdateInvoiceSettingPayload) =>
    [...settingsKeys.invoice(), 'preview', payload] as const,
};

export type LoyaltyExpirationMode = 'NEVER' | 'AFTER_DAYS' | 'END_OF_YEAR';
export type LoyaltyRedemptionMode = 'ORDER_DISCOUNT' | 'PRODUCT_SUBTOTAL';

export interface LoyaltySetting {
  id: string;
  is_enabled: boolean;
  money_per_point: number | string;
  point_value: number | string;
  award_after_payment: boolean;
  expiration_mode: LoyaltyExpirationMode;
  expiration_days: number;
  redemption_mode: LoyaltyRedemptionMode;
  min_points_to_redeem: number;
  max_redeem_percent: number;
  allow_coupon_stacking: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export type UpdateLoyaltySettingPayload = Partial<
  Omit<LoyaltySetting, 'id' | 'created_at' | 'updated_at'>
>;

export const settingsApi = {
  getStorefrontSetting: async (): Promise<StorefrontSetting> => {
    const { data } = await http.get<{ data: StorefrontSetting }>('/settings/storefront');
    return data.data;
  },

  updateStorefrontSetting: async (
    payload: UpdateStorefrontSettingPayload,
  ): Promise<StorefrontSetting> => {
    const { data } = await http.put<{ data: StorefrontSetting }>('/settings/storefront', payload);
    return data.data;
  },

  saveStorefrontHomepage: async (
    payload: SaveStorefrontHomepagePayload,
  ): Promise<StorefrontSetting> => {
    const { data } = await http.put<{ data: StorefrontSetting }>(
      '/settings/storefront/homepage',
      payload,
    );
    return data.data;
  },

  updateHomepageProductSection: async (
    id: string,
    payload: UpdateHomepageProductSectionPayload,
  ): Promise<HomepageProductSection> => {
    const { data } = await http.patch<{ data: HomepageProductSection }>(
      `/settings/storefront/homepage-sections/${id}`,
      payload,
    );
    return data.data;
  },

  createHomepageProductSection: async (
    payload: CreateHomepageProductSectionPayload,
  ): Promise<HomepageProductSection> => {
    const { data } = await http.post<{ data: HomepageProductSection }>(
      '/settings/storefront/homepage-sections',
      payload,
    );
    return data.data;
  },

  previewHomepageProductSection: async (
    payload: PreviewHomepageProductSectionPayload,
  ): Promise<HomepageProductSectionResolution> => {
    const { data } = await http.post<{ data: HomepageProductSectionResolution }>(
      '/settings/storefront/homepage-sections/preview',
      payload,
    );
    return data.data;
  },

  deleteHomepageProductSection: async (id: string): Promise<{ id: string }> => {
    const { data } = await http.delete<{ data: { id: string } }>(
      `/settings/storefront/homepage-sections/${id}`,
    );
    return data.data;
  },

  reorderHomepageProductSections: async (
    payload: ReorderHomepageProductSectionsPayload,
  ): Promise<ReorderHomepageProductSectionsPayload> => {
    const { data } = await http.put<{
      data: ReorderHomepageProductSectionsPayload;
    }>('/settings/storefront/homepage-sections/order', payload);
    return data.data;
  },

  replaceHomepageProductSectionPins: async (
    id: string,
    payload: ReplaceHomepageProductSectionPinsPayload,
  ): Promise<HomepageProductSection> => {
    const { data } = await http.put<{ data: HomepageProductSection }>(
      `/settings/storefront/homepage-sections/${id}/pinned-products`,
      payload,
    );
    return data.data;
  },

  updateHomepageProductSectionSource: async (
    id: string,
    payload: UpdateHomepageProductSectionSourcePayload,
  ): Promise<HomepageProductSection> => {
    const { data } = await http.put<{ data: HomepageProductSection }>(
      `/settings/storefront/homepage-sections/${id}/source`,
      payload,
    );
    return data.data;
  },

  updateStorefrontHeroBanners: async (
    payload: Pick<StorefrontSetting, 'hero_banners'>,
  ): Promise<StorefrontSetting> => {
    const { data } = await http.put<{ data: StorefrontSetting }>(
      '/settings/storefront/banners',
      payload,
    );
    return data.data;
  },

  uploadStorefrontHeroBannerImage: async (file: File): Promise<Asset> => {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await http.post<{ data: Asset }>(
      '/settings/storefront/banners/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return data.data;
  },

  getInvoiceSetting: async (): Promise<InvoiceSetting> => {
    const { data } = await http.get<{ data: InvoiceSetting }>('/settings/invoice');
    return data.data;
  },

  updateInvoiceSetting: async (payload: UpdateInvoiceSettingPayload): Promise<InvoiceSetting> => {
    const { data } = await http.put<{ data: InvoiceSetting }>('/settings/invoice', payload);
    return data.data;
  },

  previewInvoiceSetting: async (payload: UpdateInvoiceSettingPayload): Promise<string> => {
    const { data } = await http.post<{ data: { html: string } }>(
      '/settings/invoice/preview',
      payload,
    );
    return data.data.html;
  },

  getLoyaltySetting: async (): Promise<LoyaltySetting> => {
    const { data } = await http.get<{ data: LoyaltySetting }>('/loyalty/settings');
    return data.data;
  },

  updateLoyaltySetting: async (payload: UpdateLoyaltySettingPayload): Promise<LoyaltySetting> => {
    const { data } = await http.put<{ data: LoyaltySetting }>('/loyalty/settings', payload);
    return data.data;
  },
};
