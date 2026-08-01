import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateCodPostcodePayload,
  type CreateShippingCarrierPayload,
  type CreateShippingRatePayload,
  type CreateShippingServicePayload,
  type CreateShippingSettingPayload,
  type CreateShippingZonePayload,
  type UpdateCodPostcodePayload,
  type UpdateShippingCarrierPayload,
  type UpdateShippingRatePayload,
  type UpdateShippingSettingPayload,
  type UpdateShippingServicePayload,
  type UpdateShippingZonePayload,
} from '@repo/shared';
import { shippingApi, shippingKeys } from '../api/shipping-fee.api';

export function useShippingSetting() {
  return useQuery({
    queryKey: shippingKeys.settingsDefault(),
    queryFn: shippingApi.getSetting,
  });
}

export function useShippingSettings(enabled = true) {
  return useQuery({
    queryKey: shippingKeys.settingsList(),
    queryFn: shippingApi.getSettings,
    enabled,
    refetchOnMount: 'always',
  });
}

function invalidateShippingSettings(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: shippingKeys.settings() });
}

export function useCreateShippingSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingSettingPayload) => shippingApi.createSetting(payload),
    onSuccess: () => invalidateShippingSettings(queryClient),
  });
}

export function useUpdateShippingSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingSettingPayload }) =>
      shippingApi.updateSetting(id, payload),
    onSuccess: () => invalidateShippingSettings(queryClient),
  });
}

export function useSetDefaultShippingSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.setDefaultSetting,
    onSuccess: () => invalidateShippingSettings(queryClient),
  });
}

export function useDeleteShippingSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeSetting,
    onSuccess: () => invalidateShippingSettings(queryClient),
  });
}

export function useShippingZones() {
  return useQuery({
    queryKey: shippingKeys.zones(),
    queryFn: shippingApi.getZones,
  });
}

export function useCodPostcodes() {
  return useQuery({
    queryKey: shippingKeys.codPostcodes(),
    queryFn: shippingApi.getCodPostcodes,
  });
}

export function useCreateCodPostcode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCodPostcodePayload) => shippingApi.createCodPostcode(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.codPostcodes() }),
  });
}

export function useUpdateCodPostcode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCodPostcodePayload }) =>
      shippingApi.updateCodPostcode(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.codPostcodes() }),
  });
}

export function useDeleteCodPostcode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeCodPostcode,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.codPostcodes() }),
  });
}

export function useShippingCarriers() {
  return useQuery({
    queryKey: shippingKeys.carriers(),
    queryFn: shippingApi.getCarriers,
  });
}

export function useShippingServices() {
  return useQuery({
    queryKey: shippingKeys.services(),
    queryFn: shippingApi.getServices,
  });
}

export function useShippingRates() {
  return useQuery({
    queryKey: shippingKeys.rates(),
    queryFn: shippingApi.getRates,
  });
}

export function useCreateShippingZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingZonePayload) => shippingApi.createZone(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.zones() }),
  });
}

export function useUpdateShippingZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingZonePayload }) =>
      shippingApi.updateZone(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.zones() }),
  });
}

export function useDeleteShippingZone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeZone,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.zones() }),
  });
}

export function useCreateShippingCarrier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingCarrierPayload) => shippingApi.createCarrier(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.carriers() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
    },
  });
}

export function useUpdateShippingCarrier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingCarrierPayload }) =>
      shippingApi.updateCarrier(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.carriers() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
    },
  });
}

export function useDeleteShippingCarrier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeCarrier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.carriers() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
    },
  });
}

export function useCreateShippingService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingServicePayload) => shippingApi.createService(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.rates() });
    },
  });
}

export function useUpdateShippingService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingServicePayload }) =>
      shippingApi.updateService(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.rates() });
    },
  });
}

export function useDeleteShippingService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeService,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shippingKeys.services() });
      queryClient.invalidateQueries({ queryKey: shippingKeys.rates() });
    },
  });
}

export function useCreateShippingRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateShippingRatePayload) => shippingApi.createRate(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.rates() }),
  });
}

export function useUpdateShippingRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateShippingRatePayload }) =>
      shippingApi.updateRate(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.rates() }),
  });
}

export function useDeleteShippingRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shippingApi.removeRate,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: shippingKeys.rates() }),
  });
}
