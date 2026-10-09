import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import Script from 'next/script';
import NextTopLoader from 'nextjs-toploader';
import { Suspense } from 'react';
import Analytics from './analytics';
import WebMcpProvider from './components/agent/WebMcpProvider';
import JsonLd from './components/seo/JsonLd';
import GAListener from './ga-listener';
import './globals.css';
import { Providers } from './providers';
import {
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  SEO_KEYWORDS,
  SITE_NAME,
  SITE_URL,
} from './seo';
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '800'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Vietnam Nail Supply UK | Professional Nail Products & Tools',
  description:
    'Buy professional nail products in the UK: gels, acrylics, tools, and accessories for nail technicians with fast UK delivery.',
  keywords: SEO_KEYWORDS,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: SITE_NAME,
    description: 'Professional nail supplies in the UK',
    url: SITE_URL,
    siteName: SITE_NAME,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <Script
          id="zalo-webview-shim"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                if (typeof window === 'undefined' || window.zaloJSV2) return;
                var noop = function () {};
                var fallback = {
                  call: noop,
                  close: noop,
                  getVersion: function () { return null; },
                  open: noop,
                  postMessage: noop,
                  share: noop
                };
                window.zaloJSV2 = typeof Proxy === 'function'
                  ? new Proxy(fallback, {
                      get: function (target, prop) {
                        return prop in target ? target[prop] : noop;
                      }
                    })
                  : fallback;
              })();
            `,
          }}
        />
      </head>

      <body className={`${poppins.variable} font-poppins bg-white min-h-screen flex flex-col`}>
        <NextTopLoader
          color="var(--fs-color-primary)"
          height={3}
          showSpinner={false}
          crawl
          crawlSpeed={180}
          initialPosition={0.08}
          easing="ease-out"
          speed={250}
          shadow="0 0 10px color-mix(in srgb, var(--fs-color-primary) 55%, transparent)"
          zIndex={100000}
        />
        <WebMcpProvider />
        <JsonLd data={[buildOrganizationJsonLd(), buildWebsiteJsonLd()]} />
        <Analytics />
        <Suspense fallback={null}>
          <GAListener />
        </Suspense>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
