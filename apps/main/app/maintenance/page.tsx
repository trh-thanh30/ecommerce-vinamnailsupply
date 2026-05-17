import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Maintenance | Vietnam Nail Supply UK',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MaintenancePage() {
  return (
    <main className="min-h-screen bg-white text-zinc-950">
      <section className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-6 h-1.5 w-24 rounded-full bg-[#fd81c0]" />
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#b8116a]">
          Scheduled maintenance
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-normal sm:text-5xl">
          We will be back shortly
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-6 text-zinc-600 sm:text-base">
          Vietnam Nail Supply UK is being updated. Orders and account access are temporarily paused
          while we finish the work.
        </p>
        <div className="mt-8 rounded-md border border-zinc-200 bg-zinc-50 px-5 py-4 text-sm text-zinc-700">
          Please check back in a few minutes.
        </div>
      </section>
    </main>
  );
}
