import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Vietnam Nail Supply UK',
  description:
    'Learn about Vietnam Nail Supply UK, a supplier of professional nail products and tools for UK nail technicians.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold uppercase tracking-widest text-zinc-900">
        About Vietnam Nail Supply UK
      </h1>
      <p className="mt-4 text-sm leading-7 text-zinc-600">
        Vietnam Nail Supply UK provides professional nail products, gels, acrylics, tools, and
        accessories for nail technicians and salons across the United Kingdom.
      </p>
    </main>
  );
}
