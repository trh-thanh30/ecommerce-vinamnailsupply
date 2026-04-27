import React from 'react';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return <main className="min-h-dvh grow">{children}</main>;
}
