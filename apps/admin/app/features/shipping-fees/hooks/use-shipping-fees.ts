import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateShippingCarrierPayload,
  type CreateShippingRatePayload,
  type CreateShippingServicePayload,
  type CreateShippingZonePayload,
  type UpdateShippingCarrierPayload,
  type UpdateShippingRatePayload,
  type UpdateShippingServicePayload,
  type UpdateShippingZonePayload,
} from '@repo/shared';
import { shippingApi, shippingKeys } from '../api/shipping-fee.api';

export function useShippingZones() {
  return useQuery({
    queryKey: shippingKeys.zones(),
    queryFn: shippingApi.getZones,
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
