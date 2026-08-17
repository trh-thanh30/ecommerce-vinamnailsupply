'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo } from 'react';
import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_CAMPAIGN_BANNERS, type StorefrontSetting } from '@repo/shared';

export default function CampaignSection({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const { data: storefrontSetting } = useStorefrontSetting(initialStorefrontSetting);
  const campaigns = useMemo(() => {
    const savedCampaigns = storefrontSetting?.campaign_banners ?? [];
    const source = savedCampaigns.length ? savedCampaigns : DEFAULT_STOREFRONT_CAMPAIGN_BANNERS;

    return source.slice(0, 2).filter((campaign) => campaign.image_url);
  }, [storefrontSetting]);

  if (campaigns.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row gap-0">
          {campaigns.map((campaign) => (
            <Link
              key={campaign.id}
              href={campaign.href || '#'}
              className="relative flex-1 overflow-hidden cursor-pointer group"
            >
              <div className="aspect-21/9 md:aspect-16/7 overflow-hidden relative">
                <Image
                  src={campaign.image_url}
                  alt={campaign.alt_text || 'Campaign image'}
                  fill
                  sizes="(max-width: 767px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
                />
              </div>
              {campaign.alt_text && (
                <div className="absolute inset-0 bg-black/5 group-hover:bg-black/30 transition-colors duration-500 flex items-center justify-center">
                  <p className="text-white text-lg md:text-xl font-medium tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-opacity duration-500 transform translate-y-2 group-hover:translate-y-0">
                    {campaign.alt_text}
                  </p>
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
