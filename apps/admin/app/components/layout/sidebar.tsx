'use client';

import { cn } from '@/lib/utils';
import { Button } from '@repo/ui/button';
import { useAtom } from 'jotai';
import {
  BanknoteArrowDown,
  BanknoteArrowUp,
  Bookmark,
  Building2,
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
  Receipt,
  Settings,
  ShoppingCart,
  Tags,
  TicketPercent,
  Truck,
  Upload,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { isSidebarCollapsedAtom, isSidebarMobileOpenAtom } from '../../store/sidebar';

type SidebarItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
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
      { label: 'Products', href: '/products', icon: Package },
      { label: 'Import products', href: '/products/import', icon: Upload },
      { label: 'Categories', href: '/categories', icon: Tags },
      { label: 'Import categories', href: '/categories/import', icon: Upload },
      { label: 'Brands', href: '/brands', icon: Bookmark },
      { label: 'Media', href: '/media', icon: ImageIcon },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Inventory', href: '/inventory', icon: CirclePile },
      { label: 'Inventory Logs', href: '/inventory-logs', icon: PackageSearch },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Orders', href: '/orders', icon: BanknoteArrowUp },
      { label: 'Order refunds', href: '/order-refunds', icon: BanknoteArrowDown },
      { label: 'Reviews', href: '/reviews', icon: MessageSquareText },
      { label: 'Review reports', href: '/reviews/reports', icon: FileText },
      { label: 'Coupons', href: '/coupons', icon: TicketPercent },
      { label: 'VAT', href: '/vat', icon: Receipt },
      { label: 'Shipping', href: '/shipping', icon: Truck },
    ],
  },
  {
    label: 'Customers',
    items: [
      { label: 'Customers', href: '/customers', icon: Users },
      { label: 'Wholesale Applications', href: '/wholesale-applications', icon: Building2 },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Profile', href: '/settings/profile', icon: Settings },
      { label: 'Storefront', href: '/settings/storefront', icon: ShoppingCart },
      { label: 'Banners', href: '/settings/banner', icon: ImageIcon },
      { label: 'Loyalty points', href: '/settings/loyalty-points', icon: HandCoins },
      { label: 'Invoice', href: '/settings/invoice', icon: Receipt },
    ],
  },
];

function doesPathMatch(pathname: string, href: string) {
  if (
    href === '/shipping' &&
    (pathname === '/shipping-fees' || pathname.startsWith('/shipping-fees/'))
  ) {
    return true;
  }
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

function getActiveSidebarHref(pathname: string) {
  return sidebarGroups
    .flatMap((group) => group.items)
    .filter((item) => doesPathMatch(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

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
      if (event.key === 'Escape') {
        setIsSidebarMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarMobileOpen, setIsSidebarMobileOpen]);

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
        <nav className="custom-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pb-[calc(1rem+env(safe-area-inset-bottom))] pr-1">
          {sidebarGroups.map((group, groupIndex) => (
            <section
              key={group.label}
              aria-labelledby={`sidebar-${group.label.toLowerCase().replaceAll(' ', '-')}`}
              className={cn(isCompact && groupIndex > 0 && 'border-t pt-3')}
            >
              {!isCompact && (
                <h2
                  id={`sidebar-${group.label.toLowerCase().replaceAll(' ', '-')}`}
                  className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/70"
                >
                  {group.label}
                </h2>
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = item.href === activeHref;
                  const ItemIcon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={isCompact ? item.label : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group relative flex items-center rounded-lg text-sm font-medium transition-colors',
                        isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2',
                        isActive
                          ? 'bg-foreground text-background shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {isActive && (
                        <span className="absolute -left-3 h-5 w-0.5 rounded-r bg-foreground" />
                      )}
                      <ItemIcon
                        className={cn(
                          'size-4 shrink-0',
                          isActive
                            ? 'text-background'
                            : 'text-muted-foreground group-hover:text-foreground',
                        )}
                      />
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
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
