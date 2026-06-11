'use client';

import { useStorefrontSetting } from '@/app/hooks/useStorefrontSetting';
import { DEFAULT_STOREFRONT_FOOTER_CONFIG } from '@repo/shared';
import Link from 'next/link';

const WEBSITE_URL = 'https://vinamnailsupply.co.uk/';

function useFooterConfig() {
  const { data: storefrontSetting } = useStorefrontSetting();
  return storefrontSetting?.footer_config ?? DEFAULT_STOREFRONT_FOOTER_CONFIG;
}

export function ContactEmailLink() {
  const footerConfig = useFooterConfig();

  return (
    <a
      href={`mailto:${footerConfig.email}`}
      className="text-primary-400 underline underline-offset-4"
    >
      {footerConfig.email}
    </a>
  );
}

export function ContactEmailPhoneLinks() {
  const footerConfig = useFooterConfig();
  const phoneHref = `tel:${footerConfig.phone.replace(/[^\d+]/g, '')}`;

  return (
    <>
      <a
        href={`mailto:${footerConfig.email}`}
        className="text-primary-400 underline underline-offset-4"
      >
        {footerConfig.email}
      </a>{' '}
      or{' '}
      <a href={phoneHref} className="text-primary-400 underline underline-offset-4">
        {footerConfig.phone}
      </a>
    </>
  );
}

export function ReturnAddressDetails() {
  const footerConfig = useFooterConfig();

  return (
    <div className="mt-4 rounded-lg border border-zinc-200 p-5">
      <p className="font-semibold text-zinc-950">Return address</p>
      <p>{footerConfig.copyright_name}</p>
      <p>{footerConfig.address}</p>
    </div>
  );
}

interface LegalContactDetailsProps {
  includeWebsite?: boolean;
}

export function LegalContactDetails({ includeWebsite = false }: LegalContactDetailsProps) {
  const footerConfig = useFooterConfig();
  const phoneHref = `tel:${footerConfig.phone.replace(/[^\d+]/g, '')}`;

  return (
    <div className="mt-3 rounded-lg border border-zinc-200 p-5">
      <p className="font-semibold text-zinc-950">{footerConfig.copyright_name}</p>
      <p>Address: {footerConfig.address}</p>
      {includeWebsite ? (
        <p>
          Website:{' '}
          <Link
            href={WEBSITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-400 underline underline-offset-4"
          >
            {WEBSITE_URL}
          </Link>
        </p>
      ) : null}
      <p>
        Email:{' '}
        <a href={`mailto:${footerConfig.email}`} className="hover:text-primary-400">
          {footerConfig.email}
        </a>
      </p>
      <p>
        Phone:{' '}
        <a href={phoneHref} className="hover:text-primary-400">
          {footerConfig.phone}
        </a>
      </p>
    </div>
  );
}
