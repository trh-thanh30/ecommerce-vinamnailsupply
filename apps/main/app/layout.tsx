import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Poppins } from 'next/font/google';
import './globals.css';
import TopLoadingBar from '@/app/components/ui/TopLoadingBar';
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
  metadataBase: new URL('https://hn-supply.com'),
  title: {
    template: '%s | Hollywood Nails Supply',
    default: 'Hollywood Nails Supply | Premium Professional Nail Products',
  },
  description:
    "The UK's leading supplier for professional nail products. Shop OPI, CND, Gelish, and more. Premium quality tools, polish, and equipment for nail technicians.",
  keywords: ['nails', 'nail supply', 'professional nails', 'gel polish', 'nail tools', 'UK'],
  authors: [{ name: 'Hollywood Nails Supply' }],
  creator: 'Hollywood Nails Supply',
  publisher: 'Hollywood Nails Supply',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://hn-supply.com',
    siteName: 'Hollywood Nails Supply',
    title: 'Hollywood Nails Supply | Premium Professional Nail Products',
    description:
      "The UK's leading supplier for professional nail products. Shop OPI, CND, Gelish, and more.",
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Hollywood Nails Supply',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Hollywood Nails Supply | Premium Professional Nail Products',
    description:
      "The UK's leading supplier for professional nail products. Shop OPI, CND, Gelish, and more.",
    images: ['/og-image.jpg'],
    creator: '@hnsupply',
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
import Providers from './providers';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${poppins.variable} ${geistSans.variable} ${geistMono.variable} font-poppins bg-white min-h-screen flex flex-col`}
      >
        <TopLoadingBar />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
