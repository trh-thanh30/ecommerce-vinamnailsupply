import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Maintenance | Admin Portal',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MaintenancePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-6 h-1.5 w-24 rounded-full bg-foreground" />
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted-foreground">
          Admin maintenance
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-normal sm:text-5xl">
          Admin portal is temporarily unavailable
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
          The dashboard is being updated. Please wait until the deployment or maintenance task is
          complete before making changes.
        </p>
        <div className="mt-8 rounded-md border bg-muted px-5 py-4 text-sm text-muted-foreground">
          Refresh again in a few minutes.
        </div>
      </section>
    </main>
  );
}
