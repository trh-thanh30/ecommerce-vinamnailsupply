import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Categories | Hollywood Nails Supply',
  description: 'Browse our collection of high-quality products.',
};

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-transparent">{children}</div>;
}
