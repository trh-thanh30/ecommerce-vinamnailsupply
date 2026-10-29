import 'server-only';

import {
  DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontSetting,
} from '@repo/shared';
import { unstable_cache } from 'next/cache';
import { serverApi } from './server-api';

const STOREFRONT_SETTINGS_TIMEOUT_MS = 3000;

const DEFAULT_STOREFRONT_SETTING: StorefrontSetting = {
  id: 'default-storefront-setting',
  ...DEFAULT_STOREFRONT_SETTING_VALUES,
  homepage_product_sections: DEFAULT_HOMEPAGE_PRODUCT_SECTIONS,
  created_at: '',
  updated_at: '',
};

async function fetchStorefrontSetting(): Promise<StorefrontSetting> {
  try {
    return await serverApi.get<StorefrontSetting>('/settings/storefront', {
      timeoutMs: STOREFRONT_SETTINGS_TIMEOUT_MS,
    });
  } catch (error) {
    console.warn('Using default storefront settings:', error);
    return DEFAULT_STOREFRONT_SETTING;
  }
}

export const getStorefrontSettingServer = unstable_cache(
  fetchStorefrontSetting,
  ['storefront-setting'],
  {
    revalidate: 5 * 60,
    tags: ['storefront-setting'],
  },
);
