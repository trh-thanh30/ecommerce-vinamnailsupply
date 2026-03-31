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
  title: 'Ecommerce Supplies Product Nails',
  description: 'Welcome to our online store',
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
