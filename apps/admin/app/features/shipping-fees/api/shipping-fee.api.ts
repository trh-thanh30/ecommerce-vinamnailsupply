import {
  http,
  type CodPostcode,
  type CreateCodPostcodePayload,
  type CreateShippingCarrierPayload,
  type CreateShippingRatePayload,
  type CreateShippingServicePayload,
  type CreateShippingSettingPayload,
  type CreateShippingZonePayload,
  type ShippingCarrier,
  type ShippingRate,
  type ShippingService,
  type ShippingSetting,
  type ShippingZone,
  type UpdateShippingSettingPayload,
  type UpdateShippingCarrierPayload,
  type UpdateShippingRatePayload,
  type UpdateShippingServicePayload,
  type UpdateShippingZonePayload,
  type UpdateCodPostcodePayload,
} from '@repo/shared';

export const shippingKeys = {
  all: ['shipping'] as const,
  zones: () => [...shippingKeys.all, 'zones'] as const,
  carriers: () => [...shippingKeys.all, 'carriers'] as const,
  services: () => [...shippingKeys.all, 'services'] as const,
  rates: () => [...shippingKeys.all, 'rates'] as const,
  codPostcodes: () => [...shippingKeys.all, 'cod-postcodes'] as const,
  settings: () => [...shippingKeys.all, 'settings'] as const,
  settingsDefault: () => [...shippingKeys.settings(), 'default'] as const,
  settingsList: () => [...shippingKeys.settings(), 'list'] as const,
};

function normalizeShippingSettings(payload: unknown): ShippingSetting[] {
  if (Array.isArray(payload)) return payload as ShippingSetting[];

  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    Array.isArray((payload as { data?: unknown }).data)
  ) {
    return (payload as { data: ShippingSetting[] }).data;
  }

  if (payload && typeof payload === 'object' && 'id' in payload) {
    return [payload as ShippingSetting];
  }

  return [];
}

export const shippingApi = {
  getCodPostcodes: async (): Promise<CodPostcode[]> => {
    const { data } = await http.get<{ data: CodPostcode[] }>('/shipping/cod-postcodes');
    return data.data;
  },

  createCodPostcode: async (payload: CreateCodPostcodePayload): Promise<CodPostcode> => {
    const { data } = await http.post<{ data: CodPostcode }>('/shipping/cod-postcodes', payload);
    return data.data;
  },

  updateCodPostcode: async (
    id: string,
    payload: UpdateCodPostcodePayload,
  ): Promise<CodPostcode> => {
    const { data } = await http.put<{ data: CodPostcode }>(
      `/shipping/cod-postcodes/${id}`,
      payload,
    );
    return data.data;
  },

  removeCodPostcode: async (id: string): Promise<void> => {
    await http.delete(`/shipping/cod-postcodes/${id}`);
  },

  checkCodPostcode: async (postcode: string): Promise<boolean> => {
    const { data } = await http.get<{ data: { available: boolean } }>(
      '/shipping/cod-postcodes/check',
      { params: { postcode } },
    );
    return data.data.available;
  },

  getSetting: async (): Promise<ShippingSetting> => {
    const { data } = await http.get<{ data: ShippingSetting }>('/shipping-settings/default');
    return data.data;
  },

  getSettings: async (): Promise<ShippingSetting[]> => {
    const { data } = await http.get<{ data: ShippingSetting[] } | ShippingSetting[]>(
      '/shipping-settings',
    );
    return normalizeShippingSettings('data' in data ? data.data : data);
  },

  createSetting: async (payload: CreateShippingSettingPayload): Promise<ShippingSetting> => {
    const { data } = await http.post<{ data: ShippingSetting }>('/shipping-settings', payload);
    return data.data;
  },

  updateSetting: async (
    id: string,
    payload: UpdateShippingSettingPayload,
  ): Promise<ShippingSetting> => {
    const { data } = await http.put<{ data: ShippingSetting }>(`/shipping-settings/${id}`, payload);
    return data.data;
  },

  setDefaultSetting: async (id: string): Promise<ShippingSetting> => {
    const { data } = await http.post<{ data: ShippingSetting }>(`/shipping-settings/${id}/default`);
    return data.data;
  },

  removeSetting: async (id: string): Promise<void> => {
    await http.delete(`/shipping-settings/${id}`);
  },

  getZones: async (): Promise<ShippingZone[]> => {
    const { data } = await http.get<{ data: ShippingZone[] }>('/shipping/zones');
    return data.data;
  },

  createZone: async (payload: CreateShippingZonePayload): Promise<ShippingZone> => {
    const { data } = await http.post<{ data: ShippingZone }>('/shipping/zones', payload);
    return data.data;
  },

  updateZone: async (id: string, payload: UpdateShippingZonePayload): Promise<ShippingZone> => {
    const { data } = await http.put<{ data: ShippingZone }>(`/shipping/zones/${id}`, payload);
    return data.data;
  },

  removeZone: async (id: string): Promise<void> => {
    await http.delete(`/shipping/zones/${id}`);
  },

  getCarriers: async (): Promise<ShippingCarrier[]> => {
    const { data } = await http.get<{ data: ShippingCarrier[] }>('/shipping/carriers');
    return data.data;
  },

  createCarrier: async (payload: CreateShippingCarrierPayload): Promise<ShippingCarrier> => {
    const { data } = await http.post<{ data: ShippingCarrier }>('/shipping/carriers', payload);
    return data.data;
  },

  updateCarrier: async (
    id: string,
    payload: UpdateShippingCarrierPayload,
  ): Promise<ShippingCarrier> => {
    const { data } = await http.put<{ data: ShippingCarrier }>(`/shipping/carriers/${id}`, payload);
    return data.data;
  },

  removeCarrier: async (id: string): Promise<void> => {
    await http.delete(`/shipping/carriers/${id}`);
  },

  getServices: async (): Promise<ShippingService[]> => {
    const { data } = await http.get<{ data: ShippingService[] }>('/shipping/services');
    return data.data;
  },

  createService: async (payload: CreateShippingServicePayload): Promise<ShippingService> => {
    const { data } = await http.post<{ data: ShippingService }>('/shipping/services', payload);
    return data.data;
  },

  updateService: async (
    id: string,
    payload: UpdateShippingServicePayload,
  ): Promise<ShippingService> => {
    const { data } = await http.put<{ data: ShippingService }>(`/shipping/services/${id}`, payload);
    return data.data;
  },

  removeService: async (id: string): Promise<void> => {
    await http.delete(`/shipping/services/${id}`);
  },

  getRates: async (): Promise<ShippingRate[]> => {
    const { data } = await http.get<{ data: ShippingRate[] }>('/shipping/rates');
    return data.data;
  },

  createRate: async (payload: CreateShippingRatePayload): Promise<ShippingRate> => {
    const { data } = await http.post<{ data: ShippingRate }>('/shipping/rates', payload);
    return data.data;
  },

  updateRate: async (id: string, payload: UpdateShippingRatePayload): Promise<ShippingRate> => {
    const { data } = await http.put<{ data: ShippingRate }>(`/shipping/rates/${id}`, payload);
    return data.data;
  },

  removeRate: async (id: string): Promise<void> => {
    await http.delete(`/shipping/rates/${id}`);
  },
};
