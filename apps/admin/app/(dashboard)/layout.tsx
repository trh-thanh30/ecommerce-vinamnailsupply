'use client';

import { cn } from '@/lib/utils';
import { useAtomValue } from 'jotai';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom } from '../store/sidebar';
import { AuthGuard } from '../components/auth/AuthGuard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isCollapsed = useAtomValue(isSidebarCollapsedAtom);

  return (
    <AuthGuard>
      <div className="h-screen overflow-hidden bg-muted/30 flex">
        <Sidebar />
        <div
          className={cn(
            'flex flex-col flex-1 h-screen overflow-hidden transition-all duration-300 ease-in-out',
            isCollapsed ? 'pl-20' : 'pl-64',
          )}
        >
          <Navbar />
          <main className="flex-1 overflow-y-auto p-4 lg:p-6 animate-in fade-in duration-500">
            <div className="mx-auto">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
