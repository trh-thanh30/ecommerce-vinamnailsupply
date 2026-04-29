'use client';

import { cn } from '@/lib/utils';
import { useAtomValue, useSetAtom } from 'jotai';
import { usePathname } from 'next/navigation';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../store/sidebar';
import { AuthGuard } from '../components/auth/AuthGuard';
import { useEffect, useRef } from 'react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement | null>(null);
  const isCollapsed = useAtomValue(isSidebarCollapsedAtom);
  const isSidebarMobileOpen = useAtomValue(isSidebarMobileOpenAtom);
  const setIsSidebarMobileOpen = useSetAtom(isSidebarMobileOpenAtom);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <AuthGuard>
      <div className="flex min-h-dvh bg-muted/30 lg:h-screen lg:overflow-hidden">
        <Sidebar />
        {isSidebarMobileOpen && (
          <button
            type="button"
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[1px] lg:hidden"
            aria-label="Close navigation menu"
            onClick={() => setIsSidebarMobileOpen(false)}
          />
        )}
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col transition-all duration-300 ease-in-out min-h-dvh overflow-x-hidden lg:h-screen lg:overflow-hidden',
            'pl-0 lg:pl-72',
            isCollapsed && 'lg:pl-20',
          )}
        >
          <Navbar key={pathname} />
          <main
            ref={mainRef}
            className="flex-1 overflow-x-hidden p-3 animate-in fade-in duration-500 sm:p-4 lg:overflow-y-auto lg:overscroll-contain lg:p-6"
          >
            <div className="mx-auto min-w-0">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
