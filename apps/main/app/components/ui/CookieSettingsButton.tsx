'use client';

import { openCookiePreferences } from './CookieConsent';

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={openCookiePreferences}
      className="text-gray-900/70 transition-colors hover:text-primary-400"
    >
      Cookie Settings
    </button>
  );
}
