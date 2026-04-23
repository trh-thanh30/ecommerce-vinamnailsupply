'use client';

import Link from 'next/link';
import { Home, Search, Sparkles } from 'lucide-react';

export default function NotFoundView() {
  return (
    <section className="relative overflow-hidden bg-linear-to-b from-white via-primary-50/40 to-white">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute left-1/2 top-12 h-64 w-64 -translate-x-1/2 rounded-full bg-primary-100/50 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-primary-200/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-primary-50 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-dvh max-w-7xl items-center justify-center px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <div className="grid w-full gap-10 rounded-[2rem] border border-primary-100/70 bg-white/90 p-8 shadow-[0_25px_80px_rgba(251,47,154,0.08)] backdrop-blur md:grid-cols-[1.1fr_0.9fr] md:p-12">
          <div className="flex flex-col justify-center">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-700">
              <Sparkles className="h-4 w-4" />
              Page not found
            </div>

            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-primary-500">
              Error 404
            </p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl md:text-6xl">
              This page has gone missing from the shelf.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600 sm:text-lg">
              The link may be outdated, the page may have moved, or the URL may be incorrect. Use
              one of the shortcuts below to get back into the storefront.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
              >
                <Home className="h-4 w-4" />
                Back to home
              </Link>
              <Link
                href="/search"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-200 px-6 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:border-primary-200 hover:text-primary-600"
              >
                <Search className="h-4 w-4" />
                Browse products
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="relative flex aspect-square w-full max-w-[360px] items-center justify-center rounded-[2rem] bg-linear-to-br from-primary-500 via-primary-400 to-primary-300 p-8 text-white shadow-[0_30px_80px_rgba(251,47,154,0.25)]">
              <div className="absolute inset-4 rounded-[1.5rem] border border-white/20" />
              <div className="absolute right-6 top-6 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/85">
                Missing
              </div>
              <div className="text-center">
                <div className="text-7xl font-semibold tracking-widest leading-none sm:text-8xl">
                  404
                </div>
                <p className="mt-4 text-sm uppercase tracking-[0.4em] text-white/80">
                  Page not found
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
