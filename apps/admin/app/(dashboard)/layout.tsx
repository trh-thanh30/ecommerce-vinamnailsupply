'use client';

import { cn } from '@/lib/utils';
import { useAtomValue } from 'jotai';
import { Navbar } from '../components/layout/navbar';
import { Sidebar } from '../components/layout/sidebar';
import { isSidebarCollapsedAtom } from '../store/sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isCollapsed = useAtomValue(isSidebarCollapsedAtom);

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar />
      <div
        className={cn(
          'flex flex-col min-h-screen transition-all duration-300 ease-in-out',
          isCollapsed ? 'pl-20' : 'pl-64',
        )}
      >
        <Navbar />
        <main className="flex-1 p-6 lg:p-8 animate-in fade-in duration-500">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
