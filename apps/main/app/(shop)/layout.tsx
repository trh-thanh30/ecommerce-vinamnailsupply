import React from 'react';
import { getStorefrontSettingServer } from '../lib/storefront-setting.server';
import Footer from '../components/layout/Footer';
import { HeaderWrap } from '../components/layout/HeaderWrap';
import { StorefrontSettingsProvider } from '../providers/StorefrontSettingsProvider';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  let initialStorefrontSetting;

  try {
    initialStorefrontSetting = await getStorefrontSettingServer();
  } catch (error) {
    console.error('Error loading storefront settings for shop layout:', error);
  }

  return (
    <StorefrontSettingsProvider initialSetting={initialStorefrontSetting}>
      <HeaderWrap initialStorefrontSetting={initialStorefrontSetting} />
      <main className="grow">{children}</main>
      <Footer initialStorefrontSetting={initialStorefrontSetting} />
    </StorefrontSettingsProvider>
  );
}
