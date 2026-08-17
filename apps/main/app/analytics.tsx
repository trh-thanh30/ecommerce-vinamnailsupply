'use client';

import { GA_ID } from '@/lib/gtag';
import Script from 'next/script';
import { useEffect, useState } from 'react';

const CONSENT_STORAGE_KEY = 'moonshie_cookie_consent';
const CONSENT_CHANGE_EVENT = 'cookie-consent-change';

function hasAnalyticsConsent() {
  try {
    const rawConsent = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!rawConsent) return false;

    const consent = JSON.parse(rawConsent) as { preferences?: { analytics?: boolean } };
    return consent.preferences?.analytics === true;
  } catch {
    return false;
  }
}

export default function Analytics() {
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    const updateConsent = () => setIsEnabled(hasAnalyticsConsent());

    updateConsent();
    window.addEventListener(CONSENT_CHANGE_EVENT, updateConsent);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, updateConsent);
  }, []);

  if (!GA_ID || !isEnabled) {
    return null;
  }

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
      <Script id="ga-init" strategy="lazyOnload">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_ID}', {
            page_path: window.location.pathname,
          });
        `}
      </Script>
    </>
  );
}
