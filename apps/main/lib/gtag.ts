export const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type GtagEventParams = Record<string, unknown>;
type GtagFunction = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFunction;
  }
}

export const pageview = (url: string) => {
  if (!GA_ID || typeof window === 'undefined' || !window.gtag) {
    return;
  }

  window.gtag('config', GA_ID, {
    page_path: url,
  });
};

export const event = (action: string, params: GtagEventParams = {}) => {
  if (!GA_ID || typeof window === 'undefined' || !window.gtag) {
    return;
  }

  window.gtag('event', action, params);
};
