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
    template: '%s | Moonshie Gel & Polish',
    default: 'Moonshie Gel & Polish | Premium Professional Nail Products',
  },
  description:
    "The UK's leading supplier for professional nail products. Shop OPI, CND, Gelish, and more. Premium quality tools, polish, and equipment for nail technicians.",
  keywords: [
    'Moonshie Gel & Polish',
    'moonshie gel polish',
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
  authors: [{ name: 'Moonshie Gel & Polish' }],
  creator: 'Moonshie Gel & Polish',
  publisher: 'Moonshie Gel & Polish',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: 'https://hn-supply.com',
    siteName: 'Moonshie Gel & Polish',
    title: 'Moonshie Gel & Polish | Premium Professional Nail Products',
    description:
      "The UK's leading supplier for professional nail products. Shop OPI, CND, Gelish, and more.",
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Moonshie Gel & Polish',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Moonshie Gel & Polish | Premium Professional Nail Products',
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
import { Providers } from './providers';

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
