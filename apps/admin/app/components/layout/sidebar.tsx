'use client';

import { cn } from '@repo/ui/lib/utils';
import { Button } from '@repo/ui/button';
import { useAtom } from 'jotai';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../../store/sidebar';
import { getActiveSidebarHref, sidebarGroups } from './sidebar-navigation';
import { SidebarNavItem } from './sidebar-nav-item';

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useAtom(isSidebarCollapsedAtom);
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useAtom(isSidebarMobileOpenAtom);
  const isCompact = isCollapsed && !isSidebarMobileOpen;
  const activeHref = getActiveSidebarHref(pathname);

  useEffect(() => {
    setIsSidebarMobileOpen(false);
  }, [pathname, setIsSidebarMobileOpen]);

  useEffect(() => {
    if (!isSidebarMobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSidebarMobileOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarMobileOpen, setIsSidebarMobileOpen]);

  return (
    <aside
      aria-label="Admin sidebar"
      className={cn(
        'fixed left-0 top-0 z-40 h-dvh max-h-dvh overflow-hidden overscroll-contain border-r border-slate-200 bg-white transition-[width,transform,visibility] duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-950 motion-reduce:transition-none',
        'invisible w-72 -translate-x-full shadow-xl lg:visible lg:translate-x-0 lg:shadow-none',
        isSidebarMobileOpen && 'visible translate-x-0',
        isCollapsed ? 'lg:w-20' : 'lg:w-72',
      )}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div
          className={cn(
            'flex shrink-0 items-center justify-center px-3',
            isCompact ? 'h-20' : 'h-28',
          )}
        >
          <Link
            href="/"
            aria-label="Dashboard"
            onClick={() => setIsSidebarMobileOpen(false)}
            className="flex items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/25"
          >
            <Image
              src="/logo_black.png"
              alt="Admin logo"
              width={isCompact ? 48 : 96}
              height={isCompact ? 48 : 96}
              priority
              sizes={isCompact ? '48px' : '96px'}
              className={isCompact ? 'h-12 w-12 object-contain' : 'h-24 w-24 object-contain'}
            />
          </Link>
        </div>

        <nav
          aria-label="Main navigation"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
        >
          {sidebarGroups.map((group) => (
            <section key={group.label} aria-label={group.label} className="space-y-1 pt-4">
              {!isCompact && (
                <h2 className="px-3 pb-1 text-xs font-medium text-slate-500">{group.label}</h2>
              )}
              {group.items.map((item) => (
                <SidebarNavItem
                  key={item.label}
                  item={item}
                  activeHref={activeHref}
                  collapsed={isCompact}
                  onNavigate={() => setIsSidebarMobileOpen(false)}
                />
              ))}
            </section>
          ))}
        </nav>

        <div className="hidden shrink-0 border-t border-slate-200 p-3 dark:border-slate-800 lg:block">
          <Button
            variant="ghost"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : undefined}
            className={cn(
              'flex h-9 w-full items-center gap-3 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-50',
              isCollapsed ? 'justify-center px-0' : 'justify-start px-3',
            )}
          >
            {isCollapsed ? (
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                <span className="truncate">Collapse Sidebar</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
}
