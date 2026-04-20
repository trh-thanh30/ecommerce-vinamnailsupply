'use client';

import { cn } from '@/lib/utils';
import { useAtomValue, useSetAtom } from 'jotai';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../store/sidebar';
import { AuthGuard } from '../components/auth/AuthGuard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isCollapsed = useAtomValue(isSidebarCollapsedAtom);
  const isSidebarMobileOpen = useAtomValue(isSidebarMobileOpenAtom);
  const setIsSidebarMobileOpen = useSetAtom(isSidebarMobileOpenAtom);

  return (
    <AuthGuard>
      <div className="h-screen overflow-hidden bg-muted/30 flex">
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
            'flex min-w-0 flex-col flex-1 h-screen overflow-hidden transition-all duration-300 ease-in-out',
            'pl-0 lg:pl-72',
            isCollapsed && 'lg:pl-20',
          )}
        >
          <Navbar />
          <main className="flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-3 sm:p-4 lg:p-6 animate-in fade-in duration-500">
            <div className="mx-auto min-w-0">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
