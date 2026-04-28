import {
  http,
  type CreateShippingCarrierPayload,
  type CreateShippingRatePayload,
  type CreateShippingServicePayload,
  type CreateShippingZonePayload,
  type ShippingCarrier,
  type ShippingRate,
  type ShippingService,
  type ShippingZone,
  type UpdateShippingCarrierPayload,
  type UpdateShippingRatePayload,
  type UpdateShippingServicePayload,
  type UpdateShippingZonePayload,
} from '@repo/shared';

export const shippingKeys = {
  all: ['shipping'] as const,
  zones: () => [...shippingKeys.all, 'zones'] as const,
  carriers: () => [...shippingKeys.all, 'carriers'] as const,
  services: () => [...shippingKeys.all, 'services'] as const,
  rates: () => [...shippingKeys.all, 'rates'] as const,
};

export const shippingApi = {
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
