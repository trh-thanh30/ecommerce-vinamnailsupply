import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { settingsApi } from '@/app/api/settings.api';
import { tokenStore, type StorefrontHomepageData } from '@repo/shared';
import { useQuery } from '@tanstack/react-query';

export const STOREFRONT_HOMEPAGE_QUERY_KEY = ['storefront', 'homepage'] as const;

export function useStorefrontHomepage(initialData?: StorefrontHomepageData) {
  const pricingTier = useAuthStore((state) => state.user?.customer_tier ?? 'GUEST');
  const isPersonalizedTier = pricingTier !== 'GUEST';
  const shouldRefreshPersonalizedPrices = isPersonalizedTier || tokenStore.hasRefreshToken();

  return useQuery({
    queryKey: [...STOREFRONT_HOMEPAGE_QUERY_KEY, pricingTier],
    queryFn: settingsApi.getStorefrontHomepage,
    // Server-rendered homepage data is intentionally public. Never seed an
    // authenticated pricing cache with it, otherwise React Query can keep
    // public prices under the MEMBER/WHOLESALE query key until navigation.
    initialData: pricingTier === 'GUEST' ? initialData : undefined,
    staleTime: 2 * 60 * 1000,
    refetchOnMount:
      shouldRefreshPersonalizedPrices || !initialData?.product_sections.length ? 'always' : false,
    refetchOnWindowFocus: false,
  });
}
