import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateInvoiceSettingPayload } from '@repo/shared';
import { settingsApi, settingsKeys } from '../api/settings.api';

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
