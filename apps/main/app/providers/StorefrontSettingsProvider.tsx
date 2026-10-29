'use client';

import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_SETTING_VALUES, type StorefrontSetting } from '@repo/shared';
import { createContext, useContext, useMemo, type ReactNode } from 'react';

type ProductMetricsSettings = Pick<StorefrontSetting, 'show_product_views' | 'show_products_sold'>;

const ProductMetricsContext = createContext<ProductMetricsSettings>({
  show_product_views: DEFAULT_STOREFRONT_SETTING_VALUES.show_product_views,
  show_products_sold: DEFAULT_STOREFRONT_SETTING_VALUES.show_products_sold,
});

export function StorefrontSettingsProvider({
  initialSetting,
  children,
}: {
  initialSetting?: StorefrontSetting;
  children: ReactNode;
}) {
  const { data: setting } = useStorefrontSetting(initialSetting);
  const showViews =
    setting?.show_product_views ?? DEFAULT_STOREFRONT_SETTING_VALUES.show_product_views;
  const showSold =
    setting?.show_products_sold ?? DEFAULT_STOREFRONT_SETTING_VALUES.show_products_sold;
  const metrics = useMemo(
    () => ({ show_product_views: showViews, show_products_sold: showSold }),
    [showViews, showSold],
  );

  return (
    <ProductMetricsContext.Provider value={metrics}>{children}</ProductMetricsContext.Provider>
  );
}

export function useProductMetricsSettings() {
  return useContext(ProductMetricsContext);
}
