'use client';

import { cn } from '@/lib/utils';
import { Button } from '@repo/ui/button';
import { useAtom } from 'jotai';
import {
  Bookmark,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquareText,
  Package,
  ReceiptText,
  Settings,
  Tags,
  TicketPercent,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../../store/sidebar';

type SidebarChildItem = {
  label: string;
  href: string;
};

type SidebarItem = {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: SidebarChildItem[];
};

type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

const sidebarGroups: SidebarGroup[] = [
  {
    label: 'Dashboard',
    items: [{ label: 'Overview', href: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Catalog',
    items: [
      {
        label: 'Products',
        href: '/products',
        icon: Package,
        children: [{ label: 'Create Product', href: '/products/create' }],
      },
      {
        label: 'Inventory',
        href: '/inventory',
        icon: Warehouse,
      },
      {
        label: 'Categories',
        href: '/categories',
        icon: Tags,
        children: [{ label: 'Create Category', href: '/categories/create' }],
      },
      {
        label: 'Brands',
        href: '/brands',
        icon: Bookmark,
        children: [{ label: 'Create Brand', href: '/brands/create' }],
      },
      {
        label: 'Media',
        href: '/media',
        icon: ImageIcon,
      },
    ],
  },
  {
    label: 'Sales',
    items: [
      {
        label: 'Reviews',
        href: '/reviews',
        icon: MessageSquareText,
        children: [{ label: 'Reports', href: '/reviews/reports' }],
      },
      {
        label: 'Coupons',
        href: '/coupons',
        icon: TicketPercent,
        children: [{ label: 'Create Coupon', href: '/coupons/new' }],
      },
      {
        label: 'Shipping',
        href: '/shipping',
        icon: Truck,
      },
      {
        label: 'Invoice',
        icon: ReceiptText,
        children: [
          { label: 'Orders', href: '/orders' },
          { label: 'Order Refunds', href: '/invoice/order-refunds' },
        ],
      },
    ],
  },
  {
    label: 'Customers',
    items: [
      {
        label: 'Customers',
        href: '/customers',
        icon: Users,
        children: [{ label: 'Create Customer', href: '/customers/create' }],
      },
      {
        label: 'Wholesale Applications',
        href: '/wholesale-applications',
        icon: Building2,
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        label: 'Settings',
        href: '/settings/profile',
        icon: Settings,
        children: [
          { label: 'Profile Setting', href: '/settings/profile' },
          { label: 'Storefront Setting', href: '/settings/storefront' },
          { label: 'Banner Setting', href: '/settings/banner' },
          { label: 'Loyalty Points', href: '/settings/loyalty-points' },
          { label: 'Invoice Setting', href: '/settings/invoice' },
        ],
      },
    ],
  },
];

function isPathActive(pathname: string, href?: string) {
  if (!href) return false;
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function hasActiveChild(pathname: string, children?: SidebarChildItem[]) {
  if (!children?.length) return false;
  return children.some((child) => isPathActive(pathname, child.href));
}

function getDefaultExpandedState(pathname: string) {
  return Object.fromEntries(
    sidebarGroups.flatMap((group) =>
      group.items
        .filter((item) => item.children?.length)
        .map((item) => [
          item.label,
          isPathActive(pathname, item.href) || hasActiveChild(pathname, item.children),
        ]),
    ),
  ) as Record<string, boolean>;
}

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useAtom(isSidebarCollapsedAtom);
  const [isSidebarMobileOpen, setIsSidebarMobileOpen] = useAtom(isSidebarMobileOpenAtom);
  const isCompact = isCollapsed && !isSidebarMobileOpen;
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>(() =>
    getDefaultExpandedState(pathname),
  );

  useEffect(() => {
    setExpandedItems((prev) => {
      const next = { ...prev };

      for (const group of sidebarGroups) {
        for (const item of group.items) {
          if (!item.children?.length) continue;
          if (isPathActive(pathname, item.href) || hasActiveChild(pathname, item.children)) {
            next[item.label] = true;
          } else if (!(item.label in next)) {
            next[item.label] = false;
          }
        }
      }

      return next;
    });
  }, [pathname]);

  useEffect(() => {
    setIsSidebarMobileOpen(false);
  }, [pathname, setIsSidebarMobileOpen]);

  useEffect(() => {
    if (!isSidebarMobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSidebarMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarMobileOpen, setIsSidebarMobileOpen]);

  const toggleExpanded = (label: string) => {
    setExpandedItems((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-dvh max-h-dvh overflow-hidden overscroll-contain border-r bg-background transition-all duration-300 ease-in-out',
        'w-72 -translate-x-full shadow-xl lg:translate-x-0 lg:shadow-none',
        isSidebarMobileOpen && 'translate-x-0',
        isCollapsed ? 'lg:w-20' : 'lg:w-72',
      )}
    >
      <div className="flex h-full min-h-0 flex-col px-3 py-4">
        <div className="relative mb-4 flex items-center justify-between px-2">
          {!isCompact ? (
            <Link href="/" className="mx-auto flex items-center justify-center">
              <div className="relative h-20 w-60">
                <Image
                  src="/logo_black.png"
                  alt="Admin logo"
                  fill
                  priority
                  sizes="400px"
                  className="object-contain"
                />
              </div>
            </Link>
          ) : (
            <Link href="/" className="mx-auto flex items-center justify-center">
              <div className="relative h-10 w-10">
                <Image
                  src="/logo_black.png"
                  alt="Admin logo"
                  fill
                  priority
                  sizes="40px"
                  className="rounded-md object-contain"
                />
              </div>
            </Link>
          )}
        </div>

        <nav className="custom-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pb-[calc(1rem+env(safe-area-inset-bottom))] pr-1">
          {sidebarGroups.map((group) => (
            <div key={group.label} className="space-y-2">
              {!isCompact && (
                <p className="truncate  text-gray-800 text-nowrap px-3 text-xs font-semibold uppercase tracking-[0.24em] ">
                  {group.label}
                </p>
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = isPathActive(pathname, item.href);
                  const hasChildren = Boolean(item.children?.length);
                  const isExpanded = expandedItems[item.label];
                  const hasActiveNested = hasActiveChild(pathname, item.children);

                  return (
                    <div key={item.label} className="space-y-1">
                      <div
                        className={cn(
                          'group flex items-center rounded-xl transition-all',
                          isCompact ? 'justify-center' : 'gap-2 px-1',
                          (isActive || hasActiveNested) && 'bg-accent/80',
                        )}
                      >
                        {item.href ? (
                          <Link
                            href={item.href}
                            className={cn(
                              'flex min-w-0 flex-1 items-center rounded-xl text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground',
                              isCompact ? 'justify-center px-2 py-3' : 'gap-3 px-3 py-3',
                              isActive || hasActiveNested
                                ? 'text-accent-foreground'
                                : 'text-muted-foreground',
                            )}
                            title={isCompact ? item.label : undefined}
                          >
                            <item.icon
                              className={cn(
                                'h-4 w-4 shrink-0',
                                isActive || hasActiveNested ? 'text-primary' : 'text-current',
                              )}
                            />
                            {!isCompact && (
                              <span className="truncate text-nowrap">{item.label}</span>
                            )}
                          </Link>
                        ) : (
                          <div
                            className={cn(
                              'flex min-w-0 flex-1 items-center rounded-xl text-sm font-medium text-muted-foreground',
                              isCompact ? 'justify-center px-2 py-3' : 'gap-3 px-3 py-3',
                            )}
                            title={isCompact ? item.label : undefined}
                          >
                            <item.icon className="h-4 w-4 shrink-0" />
                            {!isCompact && (
                              <span className="truncate text-nowrap">{item.label}</span>
                            )}
                          </div>
                        )}

                        {!isCompact && hasChildren && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleExpanded(item.label)}
                            className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                            aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
                          >
                            <ChevronDown
                              className={cn(
                                'h-4 w-4 transition-transform duration-200',
                                isExpanded && 'rotate-180',
                              )}
                            />
                          </Button>
                        )}
                      </div>

                      {!isCompact && hasChildren && isExpanded && (
                        <div className="ml-5 space-y-1 border-l border-border/70 pl-4">
                          {item.children?.map((child) => {
                            const isChildActive = isPathActive(pathname, child.href);

                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                className={cn(
                                  'flex items-center rounded-lg px-3 py-2 text-sm transition-colors text-nowrap',
                                  isChildActive
                                    ? 'bg-muted font-medium text-foreground'
                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                                )}
                              >
                                <span className="truncate">{child.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={cn('mt-4 border-t pt-4', isCompact ? 'px-0' : 'px-1')}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={cn(
              'hidden w-full items-center gap-3 transition-all duration-200 active:scale-95 lg:flex',
              isCollapsed ? 'justify-center px-0' : 'justify-start px-3',
            )}
          >
            {isCollapsed ? (
              <ChevronRight className="size-4 text-gray-500 transition-all duration-300 hover:text-gray-800" />
            ) : (
              <>
                <ChevronLeft className="size-4 text-gray-500 transition-all duration-300" />
                <span className="truncate text-nowrap text-sm font-medium text-gray-500 transition-all duration-300">
                  Collapse Sidebar
                </span>
              </>
            )}
          </Button>
        </div>
      </div>
    </aside>
  );
}
