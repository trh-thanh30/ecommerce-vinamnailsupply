import { useQuery } from '@tanstack/react-query';
import { vatSettingApi } from '../api/vat-setting.api';

export function useVatSetting() {
  return useQuery({
    queryKey: ['vat-settings', 'default'],
    queryFn: vatSettingApi.getDefault,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}
