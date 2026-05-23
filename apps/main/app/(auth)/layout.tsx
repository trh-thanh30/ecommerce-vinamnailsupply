import { buildSeoMetadata } from '@/app/seo';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';

export const metadata: Metadata = buildSeoMetadata({
  title: 'Account Access | Vietnam Nail Supply UK',
  description: 'Sign in or create a Vietnam Nail Supply UK account.',
  robots: {
    index: false,
    follow: false,
  },
});

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-screen w-full flex flex-col lg:flex-row bg-[#fffcf9] overflow-hidden">
      {/* Visual Side - Hidden on mobile, shown on large screens */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-pink-50 items-center justify-center  overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-pink-200/40 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-pink-300/30 rounded-full blur-3xl animate-pulse delay-700" />

        <div className="relative z-10 text-center max-w-md">
          <Link
            href="/"
            className="inline-block transform hover:scale-105 transition-transform duration-300 mb-8"
            aria-label="Vietnam Nail Supply UK home"
          >
            {/* Using standard Next.js Image component */}
            <Image
              src="/logo_pink_280.png"
              alt="Vietnam Nail Supply UK"
              width={280}
              height={280}
              className="w-64 h-auto object-contain drop-shadow-sm"
              priority
            />
          </Link>

          <div className="space-y-6">
            <h2 className="text-4xl font-extrabold text-zinc-800 leading-tight">
              Elevate Your <span className="text-pink-600 italic">Beauty</span> Standards
            </h2>
            <p className="text-lg text-zinc-600 leading-relaxed font-medium">
              Step into the world of professional nail care. Premium quality supplies for artists
              and enthusiasts alike.
            </p>
          </div>

          {/* Subtle aesthetic decoration - simplified mockup cards */}
          {/* <div className="mt- grid grid-cols-3 gap-6 opacity-30">
            <div className="h-32 bg-linear-to-br from-pink-200 to-pink-300 rounded-3xl shadow-xl transform rotate-3" />
            <div className="h-32 bg-linear-to-br from-pink-500 to-pink-600 rounded-3xl shadow-xl transform -rotate-6" />
            <div className="h-32 bg-linear-to-br from-pink-300 to-pink-400 rounded-3xl shadow-xl transform rotate-12" />
          </div> */}
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex flex-col items-center justify-center relative pb-[20vh] lg:pb-0">
        {/* Subtle background texture or gradient for mobile */}
        <div className="absolute inset-0 bg-[radial-gradient(#fed7e2_1px,transparent_1px)] bg-size-[20px_20px] opacity-20 lg:hidden" />

        {/* Mobile Logo */}
        <div className="lg:hidden mb-8 relative z-10">
          <Link href="/" aria-label="Vietnam Nail Supply UK home">
            <Image
              src="/logo_pink_160.png"
              alt="Vietnam Nail Supply UK"
              width={160}
              height={160}
              className="w-36 h-auto object-contain drop-shadow-sm mx-auto"
              priority
            />
          </Link>
        </div>

        <div className="w-full max-w-xl md:max-w-2xl px-6 relative z-10">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-1000">{children}</div>
        </div>

        {/* Simple footer for auth pages */}
        <div className="mt-10 font-medium w-full text-center text-xs sm:text-sm text-gray-500 z-10 px-4">
          &copy; {new Date().getFullYear()} Ecommerce Supplies Nails. All rights reserved.
        </div>
      </div>
    </div>
  );
}
