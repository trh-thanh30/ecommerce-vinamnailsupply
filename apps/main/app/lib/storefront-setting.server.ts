import 'server-only';

import type { ApiResponse, StorefrontSetting } from '@repo/shared';
import { unstable_cache } from 'next/cache';

function getApiBaseUrl() {
  const baseUrl = process.env.SERVER_API_URL ?? process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl) {
    throw new Error('SERVER_API_URL or NEXT_PUBLIC_API_URL is required');
  }

  return baseUrl.replace(/\/$/, '');
}

async function fetchStorefrontSetting(): Promise<StorefrontSetting> {
  const response = await fetch(`${getApiBaseUrl()}/settings/storefront`, {
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load storefront settings (${response.status})`);
  }

  const payload = (await response.json()) as ApiResponse<StorefrontSetting>;

  if (!payload.data) {
    throw new Error(payload.message || 'Storefront settings response did not contain data');
  }

  return payload.data;
}

export const getStorefrontSettingServer = unstable_cache(
  fetchStorefrontSetting,
  ['storefront-setting'],
  {
    revalidate: 5 * 60,
    tags: ['storefront-setting'],
  },
);
