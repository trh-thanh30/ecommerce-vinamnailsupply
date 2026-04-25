'use client';

import Link from 'next/link';
import { ArrowLeft, LayoutDashboard, SearchX } from 'lucide-react';

type AdminNotFoundViewProps = {
  inDashboardShell?: boolean;
};

export function AdminNotFoundView({ inDashboardShell = false }: AdminNotFoundViewProps) {
  return (
    <section
      className={
        inDashboardShell
          ? 'min-h-[calc(100dvh-9rem)]'
          : 'min-h-dvh bg-linear-to-b from-background via-muted/20 to-background'
      }
    >
      <div
        className={`mx-auto flex max-w-5xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8 ${
          inDashboardShell ? 'min-h-[calc(100dvh-9rem)]' : 'min-h-dvh'
        }`}
      >
        <div className="grid w-full gap-6 rounded-[2rem] border border-border/70 bg-card/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-10">
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              <SearchX className="h-4 w-4" />
              Admin 404
            </div>

            <p className="mt-8 text-sm font-semibold uppercase tracking-[0.35em] text-muted-foreground">
              Missing route
            </p>
            <h1 className="mt-3 max-w-xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              This admin page does not exist.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              The URL may be incorrect, or this page may have been removed from the dashboard. Use
              one of the links below to get back to a valid admin screen.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background transition-colors hover:opacity-90"
              >
                <LayoutDashboard className="h-4 w-4" />
                Back to dashboard
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <ArrowLeft className="h-4 w-4" />
                Go to login
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-center">
            <div className="relative flex aspect-square w-full max-w-[320px] items-center justify-center rounded-[2rem] border border-border/80 bg-muted/50">
              <div className="absolute inset-5 rounded-[1.5rem] border border-dashed border-border/80" />
              <div className="text-center">
                <div className="text-7xl font-semibold tracking-widest leading-none text-foreground sm:text-8xl">
                  404
                </div>
                <p className="mt-4 text-xs font-semibold uppercase tracking-[0.4em] text-muted-foreground">
                  Route not found
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AdminNotFoundView;
