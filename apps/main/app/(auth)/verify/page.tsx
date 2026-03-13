'use client';
import { VerifyView } from '@/app/views';
import { Suspense } from 'react';

export default function VerifyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyView />
    </Suspense>
  );
}
