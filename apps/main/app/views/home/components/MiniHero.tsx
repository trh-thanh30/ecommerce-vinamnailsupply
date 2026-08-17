'use client';

import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_MINI_BANNERS, type StorefrontSetting } from '@repo/shared';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo } from 'react';

export default function MiniHero({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const { data: storefrontSetting } = useStorefrontSetting(initialStorefrontSetting);
  const miniHeroes = useMemo(() => {
    const savedMiniBanners = storefrontSetting?.mini_banners ?? [];
    const source = savedMiniBanners.length ? savedMiniBanners : DEFAULT_STOREFRONT_MINI_BANNERS;

    return source.slice(0, 3).filter((banner) => banner.image_url);
  }, [storefrontSetting]);

  if (miniHeroes.length === 0) {
    return null;
  }

  return (
    <div className="py-10">
      <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {miniHeroes.map((hero, index) => (
            <Link
              key={hero.id}
              href={hero.href || '#'}
              className="relative aspect-video overflow-hidden cursor-pointer group rounded-sm bg-zinc-100"
              style={{ minHeight: '150px' }} // Fallback height
            >
              <Image
                src={hero.image_url}
                alt={hero.title}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 ease-in-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/30 md:bg-black/20 md:group-hover:bg-black/45 transition-colors duration-500 flex flex-col items-center justify-center p-4 text-center">
                <div
                  className="animate-mobile-info md:animate-none md:transform md:translate-y-4 md:group-hover:translate-y-0 transition-transform duration-500"
                  style={{ animationDelay: `${index * 1.5}s` }}
                >
                  <h3 className="text-white text-lg md:text-xl font-medium tracking-tighter uppercase mb-1">
                    {hero.title}
                  </h3>
                  <p className="text-white/90 md:text-white/0 md:group-hover:text-white/90 text-[10px] md:text-xs font-medium uppercase tracking-widest transition-all duration-500">
                    {hero.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
