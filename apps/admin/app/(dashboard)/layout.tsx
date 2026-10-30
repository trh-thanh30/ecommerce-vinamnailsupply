'use client';

import { cn } from '@/lib/utils';
import { useAtomValue } from 'jotai';
import { usePathname } from 'next/navigation';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom } from '../store/sidebar';
import { AuthGuard } from '../components/auth/AuthGuard';
import { SeedAdminCredentialsDialog } from '../components/auth/SeedAdminCredentialsDialog';
import { useEffect, useRef } from 'react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement | null>(null);
  const isCollapsed = useAtomValue(isSidebarCollapsedAtom);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <AuthGuard>
      <div className="fixed inset-0 flex overflow-hidden bg-surface-subtle">
        <Sidebar />
        <div
          className={cn(
            'flex h-dvh min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300 ease-in-out motion-reduce:transition-none',
            'pl-0 lg:pl-72',
            isCollapsed && 'lg:pl-20',
          )}
        >
          <Navbar key={pathname} />
          <main
            ref={mainRef}
            className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 animate-in fade-in duration-500 sm:p-4 lg:p-6"
          >
            <div className="mx-auto w-full min-w-0 max-w-352">{children}</div>
          </main>
        </div>
        <SeedAdminCredentialsDialog />
      </div>
    </AuthGuard>
  );
}
