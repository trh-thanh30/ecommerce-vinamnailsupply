import 'server-only';

import type { StorefrontHomepageData } from '@repo/shared';
import { unstable_cache } from 'next/cache';
import { serverApi } from './server-api';
import { getStorefrontSettingServer } from './storefront-setting.server';

const STOREFRONT_HOMEPAGE_TIMEOUT_MS = 5000;

async function fetchStorefrontHomepage(): Promise<StorefrontHomepageData> {
  try {
    return await serverApi.get<StorefrontHomepageData>('/storefront/homepage', {
      timeoutMs: STOREFRONT_HOMEPAGE_TIMEOUT_MS,
    });
  } catch (error) {
    console.warn('Using storefront settings without homepage products:', error);
    return {
      setting: await getStorefrontSettingServer(),
      product_sections: [],
    };
  }
}

export const getStorefrontHomepageServer = unstable_cache(
  fetchStorefrontHomepage,
  ['storefront-homepage'],
  {
    revalidate: 2 * 60,
    tags: ['storefront-homepage'],
  },
);
