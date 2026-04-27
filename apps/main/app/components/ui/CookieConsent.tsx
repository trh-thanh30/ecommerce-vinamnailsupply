'use client';

import Link from 'next/link';
import { Cookie, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type ConsentPreferences = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
};

type StoredConsent = {
  version: 1;
  savedAt: string;
  preferences: ConsentPreferences;
};

const CONSENT_STORAGE_KEY = 'moonshie_cookie_consent';
const OPEN_PREFERENCES_EVENT = 'open-cookie-preferences';
const CLOSE_ANIMATION_MS = 240;

const defaultPreferences: ConsentPreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
};

function saveConsent(preferences: ConsentPreferences) {
  const consent: StoredConsent = {
    version: 1,
    savedAt: new Date().toISOString(),
    preferences,
  };

  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
  window.dispatchEvent(new CustomEvent('cookie-consent-change', { detail: consent }));
}

function hasSavedConsent() {
  try {
    const rawConsent = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!rawConsent) return false;

    const consent = JSON.parse(rawConsent) as Partial<StoredConsent>;
    return consent.version === 1 && !!consent.preferences?.necessary;
  } catch {
    return false;
  }
}

function getSavedPreferences(): ConsentPreferences {
  try {
    const rawConsent = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!rawConsent) return defaultPreferences;

    const consent = JSON.parse(rawConsent) as Partial<StoredConsent>;
    return {
      necessary: true,
      analytics: Boolean(consent.preferences?.analytics),
      marketing: Boolean(consent.preferences?.marketing),
    };
  } catch {
    return defaultPreferences;
  }
}

export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT));
}

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<ConsentPreferences>(defaultPreferences);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (hasSavedConsent()) return;

    setIsVisible(true);
    requestAnimationFrame(() => setIsOpen(true));
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isVisible]);

  useEffect(() => {
    const handleOpenPreferences = () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }

      setPreferences(getSavedPreferences());
      setShowPreferences(true);
      setIsVisible(true);
      requestAnimationFrame(() => setIsOpen(true));
    };

    window.addEventListener(OPEN_PREFERENCES_EVENT, handleOpenPreferences);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, handleOpenPreferences);
  }, []);

  if (!isVisible) return null;

  const persist = (nextPreferences: ConsentPreferences) => {
    saveConsent(nextPreferences);
    setIsOpen(false);

    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }

    closeTimerRef.current = setTimeout(() => {
      setIsVisible(false);
      setShowPreferences(false);
    }, CLOSE_ANIMATION_MS);
  };

  const togglePreference = (key: 'analytics' | 'marketing') => {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const openPreferences = () => {
    setShowPreferences(true);
    requestAnimationFrame(() => {
      contentRef.current?.scrollTo({ top: 0 });
    });
  };

  return (
    <div
      onClick={() => persist(defaultPreferences)}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/20 px-0 py-0 backdrop-blur-[1px] transition-opacity duration-300 ease-out sm:items-center sm:bg-zinc-950/35 sm:px-4 sm:py-6 sm:backdrop-blur-sm ${
        isOpen ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className={`flex max-h-[calc(100dvh-80px)] w-full flex-col overflow-hidden rounded-t-3xl border border-zinc-100 bg-white shadow-2xl shadow-zinc-950/20 transition-all duration-300 ease-out sm:h-auto sm:max-h-[calc(100dvh-48px)] sm:max-w-lg sm:rounded-2xl ${
          isOpen
            ? 'translate-y-0 opacity-100 sm:scale-100'
            : 'translate-y-8 opacity-0 sm:translate-y-4 sm:scale-[0.98]'
        }`}
      >
        <div className="shrink-0 px-5 pt-4 sm:border-b sm:border-zinc-100 sm:px-6 sm:py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-3 text-left sm:hidden">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                <Cookie size={18} />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-6 text-primary-500">
                  Cookie preferences
                </p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  Choose how optional cookies are used.
                </p>
              </div>
            </div>
            <div className="hidden min-w-0 items-center gap-3 sm:flex">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                <Cookie size={21} />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-6 text-primary-500">
                  Cookie preferences
                </p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  Choose how optional cookies are used.
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close cookie notice"
              onClick={() => persist(defaultPreferences)}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-900 transition hover:bg-zinc-100 active:scale-95 sm:size-9"
            >
              <X size={20} strokeWidth={3} />
            </button>
          </div>
        </div>

        <div
          ref={contentRef}
          className="min-h-[214px] overflow-y-auto px-5 pt-4 pb-3 transition-[min-height] duration-300 ease-out sm:min-h-[184px] sm:px-6 sm:py-4"
        >
          {showPreferences ? (
            <div className="animate-in fade-in slide-in-from-bottom-1 divide-y divide-zinc-100 rounded-lg border border-zinc-200 transition-all duration-300 ease-out">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-950 sm:text-sm">Necessary</p>
                  <p className="mt-1 text-[11px] leading-4 text-zinc-600 sm:text-xs sm:leading-5">
                    Login, cart, checkout, security.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-600">
                  Always on
                </span>
              </div>

              {[
                {
                  key: 'analytics' as const,
                  title: 'Analytics',
                  description: 'Traffic and product page insights.',
                },
                {
                  key: 'marketing' as const,
                  title: 'Marketing',
                  description: 'Ad measurement and remarketing.',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 transition hover:bg-zinc-50"
                >
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-zinc-950 sm:text-sm">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-[11px] leading-4 text-zinc-600 sm:text-xs sm:leading-5">
                      {item.description}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={preferences[item.key]}
                    onChange={() => togglePreference(item.key)}
                    className="peer sr-only"
                  />
                  <span
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
                      preferences[item.key] ? 'bg-primary-400' : 'bg-zinc-200'
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        preferences[item.key] ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <p className="animate-in fade-in slide-in-from-bottom-1 text-sm leading-6 text-zinc-700 transition-opacity duration-300 ease-out">
              To provide the best experiences, we use technologies like cookies to store and/or
              access device information. Consenting to these technologies will allow us to process
              data such as browsing behaviour or unique IDs on this site. Not consenting or
              withdrawing consent, may adversely affect certain features and functions.
            </p>
          )}
        </div>

        <div className="shrink-0 bg-white px-5 pb-[calc(16px+env(safe-area-inset-bottom))] sm:border-t sm:border-zinc-100 sm:px-6 sm:py-4">
          <div className="grid gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() =>
                persist({
                  necessary: true,
                  analytics: true,
                  marketing: true,
                })
              }
              className="h-12 rounded-lg bg-primary-400 px-5 text-sm font-normal uppercase tracking-[0.14em] text-white transition hover:bg-primary-500 active:scale-[0.99] sm:h-13 sm:font-semibold sm:tracking-[0.18em]"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => persist(defaultPreferences)}
              className="h-12 rounded-lg border border-zinc-200 bg-white px-5 text-sm font-normal uppercase tracking-[0.14em] text-zinc-900 transition hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.99] sm:font-semibold sm:tracking-[0.18em]"
            >
              Deny
            </button>
            <button
              type="button"
              onClick={() => (showPreferences ? persist(preferences) : openPreferences())}
              className="h-12 rounded-lg border border-zinc-200 bg-white px-5 text-sm font-normal uppercase tracking-[0.14em] text-zinc-900 transition hover:border-primary-300 hover:text-primary-500 active:scale-[0.99] sm:font-semibold sm:tracking-[0.18em]"
            >
              {showPreferences ? 'Save preferences' : 'View preferences'}
            </button>

            <div className="mt-1 flex justify-center gap-5 text-xs">
              <Link
                href="/cookies"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                Cookie Policy
              </Link>
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                Privacy
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
