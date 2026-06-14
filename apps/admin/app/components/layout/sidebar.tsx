'use client';

import { cn } from '@/lib/utils';
import { Button } from '@repo/ui/button';
import { useAtom } from 'jotai';
import {
  BanknoteArrowDown,
  BanknoteArrowUp,
  Bookmark,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePile,
  FileText,
  HandCoins,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquareText,
  Package,
  PackageSearch,
  Plus,
  Receipt,
  Settings,
  ShoppingCart,
  Tags,
  TicketPercent,
  Truck,
  Upload,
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
  icon?: React.ComponentType<{ className?: string }>;
};

type SidebarItem = {
  label: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: SidebarChildItem[];
};

type SidebarGroup = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: SidebarItem[];
};

const sidebarGroups: SidebarGroup[] = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    items: [{ label: 'Overview', href: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Catalog',
    icon: Package,
    items: [
      {
        label: 'Products',
        href: '/products',
        icon: Package,
        children: [
          { label: 'Create', href: '/products/create', icon: Plus },
          { label: 'Import', href: '/products/import', icon: Upload },
        ],
      },
      {
        label: 'Categories',
        href: '/categories',
        icon: Tags,
        children: [
          { label: 'Create', href: '/categories/create', icon: Plus },
          { label: 'Import', href: '/categories/import', icon: Upload },
        ],
      },
      {
        label: 'Brands',
        href: '/brands',
        icon: Bookmark,
        children: [{ label: 'Create', href: '/brands/create', icon: Plus }],
      },
      { label: 'Media', href: '/media', icon: ImageIcon },
    ],
  },
  {
    label: 'Stock Management',
    icon: Warehouse,
    items: [
      { label: 'Inventory', href: '/inventory', icon: CirclePile },
      { label: 'Inventory Logs', href: '/inventory-logs', icon: PackageSearch },
    ],
  },
  {
    label: 'Commerce',
    icon: ShoppingCart,
    items: [
      {
        label: 'Reviews',
        href: '/reviews',
        icon: MessageSquareText,
        children: [{ label: 'Reports', href: '/reviews/reports', icon: FileText }],
      },
      {
        label: 'Coupons',
        href: '/coupons',
        icon: TicketPercent,
        children: [{ label: 'Create', href: '/coupons/new', icon: Plus }],
      },
      {
        label: 'VAT',
        href: '/vat',
        icon: Receipt,
        children: [{ label: 'Create', href: '/vat/new', icon: Plus }],
      },

      {
        label: 'Shipping',
        href: '/shipping',
        icon: Truck,
        children: [{ label: 'Create Rate', href: '/shipping-fees/new', icon: Plus }],
      },
    ],
  },
  {
    label: 'Orders',
    icon: HandCoins,
    items: [
      {
        label: 'Orders',
        href: '/orders',
        icon: BanknoteArrowUp,
        children: [{ label: 'Create', href: '/orders/create', icon: Plus }],
      },
      {
        label: 'Order Refunds',
        href: '/order-refunds',
        icon: BanknoteArrowDown,
        children: [{ label: 'Create', href: '/order-refunds/create', icon: Plus }],
      },
    ],
  },
  {
    label: 'Customers',
    icon: Users,
    items: [
      {
        label: 'Customers',
        href: '/customers',
        icon: Users,
        children: [{ label: 'Create', href: '/customers/create', icon: Plus }],
      },
      { label: 'Wholesale Applications', href: '/wholesale-applications', icon: Building2 },
    ],
  },
  {
    label: 'System',
    icon: Settings,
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
  if (
    href === '/shipping' &&
    (pathname === '/shipping-fees' || pathname.startsWith('/shipping-fees/'))
  ) {
    return true;
  }
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function hasActiveChild(pathname: string, children?: SidebarChildItem[]) {
  if (!children?.length) return false;
  return children.some((child) => isPathActive(pathname, child.href));
}

function isGroupActive(pathname: string, group: SidebarGroup) {
  return group.items.some(
    (item) => isPathActive(pathname, item.href) || hasActiveChild(pathname, item.children),
  );
}

function getDefaultGroupExpandedState(pathname: string) {
  return Object.fromEntries(
    sidebarGroups.map((group) => [group.label, isGroupActive(pathname, group)]),
  ) as Record<string, boolean>;
}

function getDefaultItemExpandedState(pathname: string) {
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

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() =>
    getDefaultGroupExpandedState(pathname),
  );
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>(() =>
    getDefaultItemExpandedState(pathname),
  );

  // Sync expanded states when pathname changes
  useEffect(() => {
    setExpandedGroups((prev) => {
      const next = { ...prev };
      for (const group of sidebarGroups) {
        if (isGroupActive(pathname, group)) {
          next[group.label] = true;
        }
      }
      return next;
    });

    setExpandedItems((prev) => {
      const next = { ...prev };
      for (const group of sidebarGroups) {
        for (const item of group.items) {
          if (
            item.children?.length &&
            (isPathActive(pathname, item.href) || hasActiveChild(pathname, item.children))
          ) {
            next[item.label] = true;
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

  const toggleGroup = (label: string) => {
    if (isCompact) {
      setIsCollapsed(false);
      setExpandedGroups((prev) => ({ ...prev, [label]: true }));
    } else {
      setExpandedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
    }
  };

  const toggleItem = (label: string) => {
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
        {/* Logo Section */}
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

        {/* Navigation Section */}
        <nav className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pb-[calc(1rem+env(safe-area-inset-bottom))] pr-1">
          {sidebarGroups.map((group) => {
            const hasActiveItem = isGroupActive(pathname, group);
            const isExpanded = expandedGroups[group.label];
            const GroupIcon = group.icon;

            return (
              <div key={group.label} className="space-y-1">
                {/* Group Dropdown Header Button */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  className={cn(
                    'flex w-full items-center rounded-xl text-sm font-semibold transition-all hover:bg-accent/80 hover:text-accent-foreground cursor-pointer',
                    isCompact ? 'justify-center px-2 py-3' : 'justify-between px-3 py-3',
                    hasActiveItem ? 'text-primary bg-accent/50' : 'text-gray-700',
                  )}
                  title={isCompact ? group.label : undefined}
                >
                  <div className={cn('flex items-center', isCompact ? 'justify-center' : 'gap-3')}>
                    <GroupIcon
                      className={cn(
                        'h-4.5 w-4.5 shrink-0',
                        hasActiveItem ? 'text-primary' : 'text-gray-500',
                      )}
                    />
                    {!isCompact && <span className="truncate text-nowrap">{group.label}</span>}
                  </div>
                  {!isCompact && (
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 text-gray-500 transition-transform duration-200',
                        isExpanded && 'rotate-180',
                      )}
                    />
                  )}
                </button>

                {/* Sub-items list */}
                {!isCompact && isExpanded && (
                  <div className="ml-4.5 space-y-1 border-l border-border/70 pl-3">
                    {group.items.map((item) => {
                      const isActive = isPathActive(pathname, item.href);
                      const hasChildren = Boolean(item.children?.length);
                      const isItemExpanded = expandedItems[item.label];
                      const hasActiveNested = hasActiveChild(pathname, item.children);
                      const ItemIcon = item.icon;

                      return (
                        <div key={item.label} className="space-y-1">
                          <div
                            className={cn(
                              'group flex items-center rounded-xl transition-all',
                              (isActive || hasActiveNested) && 'bg-accent/40',
                            )}
                          >
                            <Link
                              href={item.href || '#'}
                              className={cn(
                                'flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all text-nowrap',
                                isActive || hasActiveNested
                                  ? 'text-primary font-semibold'
                                  : 'text-muted-foreground hover:bg-accent/40 hover:text-foreground',
                              )}
                            >
                              <ItemIcon
                                className={cn(
                                  'h-4 w-4 shrink-0',
                                  isActive || hasActiveNested
                                    ? 'text-primary'
                                    : 'text-muted-foreground',
                                )}
                              />
                              <span className="truncate">{item.label}</span>
                            </Link>

                            {hasChildren && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => toggleItem(item.label)}
                                className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground mr-1"
                                aria-label={`${isItemExpanded ? 'Collapse' : 'Expand'} ${item.label}`}
                              >
                                <ChevronDown
                                  className={cn(
                                    'h-4 w-4 transition-transform duration-200',
                                    isItemExpanded && 'rotate-180',
                                  )}
                                />
                              </Button>
                            )}
                          </div>

                          {/* Nested children (e.g. Settings pages) */}
                          {hasChildren && isItemExpanded && (
                            <div className="ml-4.5 space-y-1 border-l border-border/70 pl-3">
                              {item.children?.map((child) => {
                                const isChildActive = isPathActive(pathname, child.href);
                                const ChildIcon = child.icon;

                                return (
                                  <Link
                                    key={child.href}
                                    href={child.href}
                                    className={cn(
                                      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-all text-nowrap font-medium',
                                      isChildActive
                                        ? 'bg-accent/60 font-semibold text-primary shadow-sm'
                                        : 'text-muted-foreground hover:bg-accent/30 hover:text-foreground',
                                    )}
                                  >
                                    {ChildIcon && (
                                      <ChildIcon
                                        className={cn(
                                          'h-3.5 w-3.5 shrink-0',
                                          isChildActive ? 'text-primary' : 'text-muted-foreground',
                                        )}
                                      />
                                    )}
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
                )}
              </div>
            );
          })}
        </nav>

        {/* Sidebar Collapse Toggle Button */}
        <div className={cn('mt-4 pt-4 border-t ', isCompact ? 'px-0' : 'px-1')}>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={cn(
              'hidden w-full items-center gap-3 transition-all duration-200 active:scale-95 lg:flex hover:cursor-pointer',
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
