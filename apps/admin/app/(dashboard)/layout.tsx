'use client';

import { cn } from '@/lib/utils';
import { useAtomValue, useSetAtom } from 'jotai';
import { usePathname } from 'next/navigation';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../store/sidebar';
import { AuthGuard } from '../components/auth/AuthGuard';
import { SeedAdminCredentialsDialog } from '../components/auth/SeedAdminCredentialsDialog';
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

  useEffect(() => {
    if (!isSidebarMobileOpen) return;

    const scrollY = window.scrollY;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPosition = document.body.style.position;
    const previousBodyTop = document.body.style.top;
    const previousBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.position = previousBodyPosition;
      document.body.style.top = previousBodyTop;
      document.body.style.width = previousBodyWidth;
      window.scrollTo({ top: scrollY, left: 0, behavior: 'instant' });
    };
  }, [isSidebarMobileOpen]);

  return (
    <AuthGuard>
      <div className="fixed inset-0 flex overflow-hidden bg-surface-subtle">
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
            'flex h-dvh min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300 ease-in-out',
            'pl-0 lg:pl-72',
            isCollapsed && 'lg:pl-20',
          )}
        >
          <Navbar key={pathname} />
          <main
            ref={mainRef}
            className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-3 animate-in fade-in duration-500 sm:p-4 lg:p-6"
          >
            <div className="mx-auto min-w-0">{children}</div>
          </main>
        </div>
        <SeedAdminCredentialsDialog />
      </div>
    </AuthGuard>
  );
}
