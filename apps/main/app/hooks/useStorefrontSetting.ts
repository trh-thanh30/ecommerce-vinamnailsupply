import { useQuery } from '@tanstack/react-query';
import type { StorefrontSetting } from '@repo/shared';
import { settingsApi } from '../api/settings.api';

export const STOREFRONT_SETTING_QUERY_KEY = ['settings', 'storefront'] as const;

export function useStorefrontSetting(initialData?: StorefrontSetting) {
  return useQuery({
    queryKey: STOREFRONT_SETTING_QUERY_KEY,
    queryFn: settingsApi.getStorefrontSetting,
    initialData,
    staleTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });
}
