'use client';

import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG } from '@repo/shared';
import Image from 'next/image';
import Link from 'next/link';
import {
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Mail,
  MapPin,
  Phone,
  Clock,
  Heart,
} from 'lucide-react';
import { CookieSettingsButton } from '../ui/CookieSettingsButton';
import type { StorefrontSetting } from '@repo/shared';

export default function Footer({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const currentYear = new Date().getFullYear();
  const { data: storefrontSetting } = useStorefrontSetting(initialStorefrontSetting);
  const footerConfig = storefrontSetting?.footer_config ?? DEFAULT_STOREFRONT_FOOTER_CONFIG;
  const socialIcons = {
    instagram: Instagram,
    facebook: Facebook,
    twitter: Twitter,
    youtube: Youtube,
  };

  return (
    <footer className="bg-white pt-16 pb-8 border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-8 items-start">
          {/* Column 1: Brand & Social */}
          <div className="flex flex-col space-y-4">
            <Link href="/" className="inline-block -mt-2" aria-label="Vietnam Nail Supply UK home">
              <Image
                src="/logo_pink_160.png"
                alt="Vietnam Nail Supply UK"
                width={160}
                height={160}
                className="h-28 w-auto object-contain mix-blend-multiply"
              />
            </Link>
            <p className="text-gray-900/80 text-sm leading-relaxed font-normal pr-4">
              {footerConfig.brand_description}
            </p>
            <div className="flex space-x-3 pt-2">
              {footerConfig.social_links.map((socialLink) => {
                const Icon = socialIcons[socialLink.platform];
                return (
                  <a
                    key={socialLink.platform}
                    href={socialLink.href}
                    className="p-2.5 bg-primary-400 text-[#fff9f3] rounded-full shadow-md hover:bg-primary-400 hover:text-white transition-all duration-300"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={socialLink.platform}
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="pt-2">
            <h3 className="text-primary-400 font-medium text-xl mb-7 uppercase tracking-[0.2em] relative inline-block">
              {footerConfig.explore_title}
              <span className="absolute -bottom-2 left-0 w-8 h-0.5 bg-primary-400"></span>
            </h3>
            <ul className="space-y-4">
              {footerConfig.explore_links.map((footerLink) => (
                <li key={`${footerLink.label}-${footerLink.href}`}>
                  <Link
                    href={footerLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-gray-900/70 hover:text-primary-400 transition-colors text-sm flex items-center group font-normal"
                  >
                    {footerLink.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Contact Info */}
          <div className="pt-2">
            <h3 className="text-primary-400 font-medium text-xl mb-7 uppercase tracking-[0.2em] relative inline-block">
              {footerConfig.information_title}
              <span className="absolute -bottom-2 left-0 w-8 h-0.5 bg-primary-400"></span>
            </h3>
            <ul className="space-y-4 text-sm text-gray-900/70 font-normal">
              <li className="flex items-start space-x-3">
                <MapPin size={18} className="text-primary-400 shrink-0 mt-0.5" />
                <span>{footerConfig.address}</span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone size={18} className="text-primary-400 shrink-0" />
                <a
                  href={`tel:${footerConfig.phone}`}
                  className="transition-colors hover:text-primary-400"
                >
                  {footerConfig.phone}
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Mail size={18} className="text-primary-400 shrink-0" />
                <a
                  href={`mailto:${footerConfig.email}`}
                  className="transition-colors hover:text-primary-400"
                >
                  {footerConfig.email}
                </a>
              </li>
              <li className="flex items-start space-x-3 pt-2">
                <Clock size={18} className="text-primary-400 shrink-0 mt-0.5" />
                <div>
                  {footerConfig.business_hours.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </li>
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div className="pt-2 flex flex-col">
            <h3 className="text-primary-400 font-medium text-xl mb-7 uppercase tracking-[0.2em] relative inline-block">
              {footerConfig.newsletter_title}
              <span className="absolute -bottom-2 left-0 w-8 h-0.5 bg-primary-400"></span>
            </h3>
            <p className="text-sm text-gray-900/70 mb-6 leading-relaxed font-normal">
              {footerConfig.newsletter_description}
            </p>
            <form className="flex flex-col space-y-3">
              <input
                type="email"
                placeholder="Email Address"
                className="w-full bg-white/50 border border-primary-500/10 px-4 py-3 rounded-full focus:outline-none focus:border-primary-500 transition-all text-sm placeholder:text-gray-900/30 text-gray-900"
                required
              />
              <button
                type="submit"
                className="w-full bg-primary-400 cursor-pointer hover:opacity-90 text-[#fff9f3] py-3 rounded-full text-sm font-medium hover:bg-primary-500-light transition-all duration-300 uppercase tracking-widest shadow-lg shadow-primary-500/20"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-primary-500/5 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-gray-900/40 text-[10px] sm:text-xs flex flex-col sm:flex-row items-center font-medium text-center sm:text-left gap-1 sm:gap-0">
            <span>
              &copy; {currentYear} {footerConfig.copyright_name}.
            </span>
            <span className="hidden sm:inline mx-2 text-gold">|</span>
            <span className="flex items-center">
              <Heart size={10} className="mx-1 text-primary-400 fill-primary-400" />
              {footerConfig.copyright_note}
            </span>
            <span className="hidden sm:inline mx-2 text-gold">|</span>
            <CookieSettingsButton />
          </p>
          <div className="flex items-center gap-2.5">
            {[
              { src: '/icon/visa.svg', alt: 'Visa' },
              { src: '/icon/master-card.svg', alt: 'MasterCard' },
              { src: '/icon/paypal.svg', alt: 'PayPal' },
              { src: '/icon/stripe.svg', alt: 'Stripe' },
            ].map((icon) => (
              <div
                key={icon.alt}
                className="w-12 h-7.5 bg-white rounded-md border border-zinc-200 flex items-center justify-center p-1.5 shadow-sm hover:border-primary-300 hover:shadow-md transition-all duration-300 group/payment hover:-translate-y-0.5"
              >
                <div className="relative w-full h-full">
                  <Image
                    src={icon.src}
                    alt={icon.alt}
                    fill
                    className="object-contain filter brightness-100 group-hover/payment:brightness-105 transition-all"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
