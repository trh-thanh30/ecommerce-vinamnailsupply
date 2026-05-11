'use client';

import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG } from '@repo/shared';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';

export default function ContactInfo() {
  const { data: storefrontSetting } = useStorefrontSetting();
  const footerConfig = storefrontSetting?.footer_config ?? DEFAULT_STOREFRONT_FOOTER_CONFIG;
  const phoneHref = footerConfig.phone ? `tel:${footerConfig.phone.replace(/[^\d+]/g, '')}` : '#';
  const emailHref = footerConfig.email ? `mailto:${footerConfig.email}` : '#';
  const addressHref = footerConfig.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(footerConfig.address)}`
    : '#';

  const contactItems = [
    {
      icon: Mail,
      label: 'Email',
      value: footerConfig.email,
      href: emailHref,
    },
    {
      icon: Phone,
      label: 'Phone',
      value: footerConfig.phone,
      href: phoneHref,
    },
    {
      icon: MapPin,
      label: 'Address',
      value: footerConfig.address,
      href: addressHref,
      external: true,
    },
    {
      icon: Clock,
      label: 'Opening hours',
      value: footerConfig.business_hours,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {contactItems.map((item) => {
        const Icon = item.icon;
        const content = (
          <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500 border border-primary-100/30">
              <Icon size={18} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-zinc-950 uppercase tracking-wide">
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-5 text-zinc-600">
                {Array.isArray(item.value)
                  ? item.value.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))
                  : item.value}
              </span>
            </span>
          </>
        );

        if (item.href) {
          return (
            <a
              key={item.label}
              href={item.href}
              target={item.external ? '_blank' : undefined}
              rel={item.external ? 'noopener noreferrer' : undefined}
              className="flex gap-4 rounded-none border border-zinc-200 p-5 transition hover:border-primary-300 hover:bg-primary-50/50"
            >
              {content}
            </a>
          );
        }

        return (
          <div key={item.label} className="flex gap-4 rounded-none border border-zinc-200 p-5">
            {content}
          </div>
        );
      })}
    </div>
  );
}
