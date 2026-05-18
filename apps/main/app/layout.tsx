import type { Metadata, Viewport } from 'next';
import { Poppins } from 'next/font/google';
import localFont from 'next/font/local';
import Script from 'next/script';
import { Suspense } from 'react';
import Analytics from './analytics';
import GAListener from './ga-listener';
import './globals.css';
import { Providers } from './providers';
import { SEO_KEYWORDS, SITE_NAME, SITE_URL } from './seo';
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-poppins',
});

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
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
      <body
        className={`${poppins.variable} ${geistSans.variable} ${geistMono.variable} font-poppins bg-white min-h-screen flex flex-col`}
      >
        <Analytics />
        <Suspense fallback={null}>
          <GAListener />
        </Suspense>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
