import { useQuery } from '@tanstack/react-query';
import { settingsApi } from '../api/settings.api';

export function useStorefrontSetting() {
  return useQuery({
    queryKey: ['settings', 'storefront'],
    queryFn: settingsApi.getStorefrontSetting,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}
