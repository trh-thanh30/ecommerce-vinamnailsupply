import type { Metadata } from 'next';
import Link from 'next/link';
import { API_BASE_URL } from '../../lib/discovery';

export const metadata: Metadata = {
  title: 'Public Catalog API | Vietnam Nail Supply UK',
  description: 'Documentation for the public, read-only product catalog API.',
  robots: { index: true, follow: true },
};

export default function ApiDocumentationPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Public Catalog API</h1>
      <p className="mt-4 text-gray-700">
        The storefront exposes read-only product and category endpoints for catalog discovery.
        Prices and stock can change, so clients should use live responses.
      </p>

      <h2 className="mt-10 text-2xl font-semibold">Base URL</h2>
      <code className="mt-3 block rounded bg-gray-100 p-4">{API_BASE_URL}</code>

      <h2 className="mt-10 text-2xl font-semibold">Endpoints</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6 text-gray-700">
        <li>
          <code>GET /products</code> — list or search products
        </li>
        <li>
          <code>GET /products/slug/{'{slug}'}</code> — retrieve current product details
        </li>
        <li>
          <code>GET /categories</code> — list categories
        </li>
        <li>
          <code>GET /categories/tree</code> — retrieve the category hierarchy
        </li>
      </ul>

      <p className="mt-10">
        <Link className="text-pink-700 underline" href="/openapi.json">
          OpenAPI 3.1 description
        </Link>
      </p>
    </main>
  );
}
