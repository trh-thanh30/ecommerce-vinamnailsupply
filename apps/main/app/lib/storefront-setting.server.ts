import 'server-only';

import {
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type ApiResponse,
  type StorefrontSetting,
} from '@repo/shared';
import { unstable_cache } from 'next/cache';

const STOREFRONT_SETTINGS_TIMEOUT_MS = 3000;

const DEFAULT_STOREFRONT_SETTING: StorefrontSetting = {
  id: 'default-storefront-setting',
  ...DEFAULT_STOREFRONT_SETTING_VALUES,
  created_at: '',
  updated_at: '',
};

function getApiBaseUrl() {
  const baseUrl = process.env.SERVER_API_URL ?? process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl) {
    throw new Error('SERVER_API_URL or NEXT_PUBLIC_API_URL is required');
  }

  return baseUrl.replace(/\/$/, '');
}

async function fetchStorefrontSetting(): Promise<StorefrontSetting> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/settings/storefront`, {
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(STOREFRONT_SETTINGS_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(`Failed to load storefront settings (${response.status})`);
    }

    const payload = (await response.json()) as ApiResponse<StorefrontSetting>;

    if (!payload.data) {
      throw new Error(payload.message || 'Storefront settings response did not contain data');
    }

    return payload.data;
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
