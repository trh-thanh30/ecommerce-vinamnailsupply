'use client';

import { cn } from '@repo/ui/lib/utils';
import { Button } from '@repo/ui/button';
import { useAtom, useSetAtom } from 'jotai';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import adminLogo from '../../../public/logo_black.png';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../../store/sidebar';
import { getActiveSidebarHref, sidebarGroups } from './sidebar-navigation';
import { SidebarNavItem } from './sidebar-nav-item';

export function Sidebar({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useAtom(isSidebarCollapsedAtom);
  const setIsSidebarMobileOpen = useSetAtom(isSidebarMobileOpenAtom);
  const isCompact = isCollapsed && !mobile;
  const activeHref = getActiveSidebarHref(pathname);

  return (
    <aside
      aria-label="Admin sidebar"
      className={cn(
        'overflow-hidden overscroll-contain bg-white dark:bg-slate-950',
        mobile
          ? 'h-full min-h-0 w-full'
          : 'fixed inset-y-0 left-0 z-40 hidden h-dvh border-r border-slate-200 transition-all duration-300 ease-in-out dark:border-slate-800 lg:block motion-reduce:transition-none',
        !mobile && (isCollapsed ? 'w-20' : 'w-72'),
      )}
    >
      <div className="flex h-full min-h-0 flex-col">
        <div
          className={cn(
            'flex shrink-0 items-center justify-center px-3 transition-[height] duration-300 ease-in-out motion-reduce:transition-none',
            isCompact ? 'h-20' : 'h-28',
          )}
        >
          <Link
            href="/"
            aria-label="Dashboard"
            onClick={() => setIsSidebarMobileOpen(false)}
            className="grid size-24 shrink-0 place-items-center rounded-md focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/25"
          >
            <Image
              src={adminLogo}
              alt=""
              width={96}
              height={96}
              priority
              sizes="96px"
              className={cn(
                'col-start-1 row-start-1 h-24 w-24 max-w-none object-contain transition-opacity duration-150 ease-in-out motion-reduce:delay-0 motion-reduce:transition-none',
                isCompact ? 'opacity-0 delay-0' : 'opacity-100 delay-150',
              )}
            />
            <Image
              src={adminLogo}
              alt=""
              width={48}
              height={48}
              loading="eager"
              sizes="48px"
              className={cn(
                'col-start-1 row-start-1 h-12 w-12 max-w-none object-contain transition-opacity duration-150 ease-in-out motion-reduce:delay-0 motion-reduce:transition-none',
                isCompact ? 'opacity-100 delay-150' : 'opacity-0 delay-0',
              )}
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

        {!mobile && (
          <div className="shrink-0 border-t border-slate-200 p-3 dark:border-slate-800">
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
        )}
      </div>
    </aside>
  );
}
