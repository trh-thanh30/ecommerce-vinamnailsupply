import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
});

export const metadata: Metadata = {
  title: 'Admin Portal',
  description: 'Ecommerce Admin Dashboard',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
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

      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
