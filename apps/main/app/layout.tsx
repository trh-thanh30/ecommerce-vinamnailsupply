import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Poppins } from 'next/font/google';
import { Suspense } from 'react';
import Script from 'next/script';
import Analytics from './analytics';
import './globals.css';
import GAListener from './ga-listener';
import type { Viewport } from 'next';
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
  metadataBase: new URL('https://vinamnailsupply.co.uk'),
  title: 'Vietnam Nail Supply UK | Professional Nail Products & Tools',
  description:
    'Buy professional nail products in the UK: gels, acrylics, tools, and accessories for nail technicians with fast UK delivery.',
  keywords: [
    'Vietnam Nail Supply UK',
    'Vinam Nail Supply',
    'vinam nail supply',
    'gel polish',
    'nail polish',
    'professional nail products',
    'nail supply',
    'nail supplies',
    'nail tools',
    'nail technician supplies',
    'salon nail products',
    'UV gel polish',
    'LED gel polish',
    'base coat',
    'top coat',
    'builder gel',
    'nail art supplies',
    'manicure products',
    'pedicure products',
    'nail care',
    'UK nail supply',
  ],
  authors: [{ name: 'Vietnam Nail Supply UK' }],
  creator: 'Vietnam Nail Supply UK',
  publisher: 'Vietnam Nail Supply UK',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Vietnam Nail Supply UK',
    description: 'Professional nail supplies in the UK',
    url: 'https://vinamnailsupply.co.uk',
    siteName: 'Vietnam Nail Supply UK',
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
import { Providers } from './providers';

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
