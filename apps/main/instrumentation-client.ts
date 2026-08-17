type SentryModule = typeof import('@sentry/nextjs');

let sentry: SentryModule | undefined;
let initializationPromise: Promise<void> | undefined;

function initializeSentry() {
  if (initializationPromise) return initializationPromise;

  initializationPromise = import('@sentry/nextjs').then((module) => {
    sentry = module;

    module.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN_MAIN,
      sendDefaultPii: false,
      tracesSampleRate: process.env.NODE_ENV === 'development' ? 1.0 : 0.1,

      // Replay/rrweb is intentionally excluded from the storefront bundle.
      replaysSessionSampleRate: 0,
      replaysOnErrorSampleRate: 0,

      beforeSend(event, hint) {
        const error = hint.originalException;
        const message =
          error instanceof Error
            ? error.message
            : typeof error === 'string'
              ? error
              : event.exception?.values?.[0]?.value;

        if (message?.includes("Can't find variable: zaloJSV2")) {
          return null;
        }

        return event;
      },
    });
  });

  return initializationPromise;
}

function scheduleSentryInitialization() {
  const initialize = () => void initializeSentry();

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initialize, { timeout: 3000 });
    return;
  }

  globalThis.setTimeout(initialize, 2000);
}

if (document.readyState === 'complete') {
  scheduleSentryInitialization();
} else {
  window.addEventListener('load', scheduleSentryInitialization, { once: true });
}

export function onRouterTransitionStart(
  ...args: Parameters<SentryModule['captureRouterTransitionStart']>
) {
  sentry?.captureRouterTransitionStart(...args);
}
