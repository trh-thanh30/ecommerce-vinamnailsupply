'use client';
import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { useAtom } from 'jotai';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOutIcon,
  Package,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Warehouse,
  Image as ImageIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { isSidebarCollapsedAtom } from '../../store/sidebar';

const navItems = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Inventory', href: '/inventory', icon: Warehouse },
  { label: 'Categories', href: '/categories', icon: Tags },
  { label: 'Brands', href: '/brands', icon: Bookmark },
  { label: 'Media', href: '/media', icon: ImageIcon },
  { label: 'Coupons', href: '/coupons', icon: Tags },
  { label: 'Orders', href: '/orders', icon: ShoppingCart },
  { label: 'Shipping', href: '/shipping-fees', icon: Truck },
  { label: 'Customers', href: '/customers', icon: Users },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { logout } = useAuth();
  const { error, success } = useToast();
  const pathname = usePathname();
  const router = useRouter();

  const [isCollapsed, setIsCollapsed] = useAtom(isSidebarCollapsedAtom);

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        success('Logout success');
        router.push('/login');
      },
      onError: (err) => {
        error(err.message || 'Logout failed');
      },
    });
  };

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen border-r bg-background transition-all duration-300 ease-in-out',
        isCollapsed ? 'w-20' : 'w-64',
      )}
    >
      <div className="flex h-full flex-col px-3 py-4">
        <div className="mb-10 flex items-center justify-between px-2">
          {!isCollapsed && (
            <span className="text-2xl font-bold tracking-tight text-primary animate-in fade-in duration-300">
              ADMIN
            </span>
          )}
          {isCollapsed && (
            <span className="mx-auto text-xl font-bold tracking-tight text-primary animate-in fade-in duration-300">
              A
            </span>
          )}
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === '/' ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground',
                  isActive ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
                  isCollapsed && 'justify-center px-2',
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <item.icon className={cn('h-4 w-4 shrink-0', isActive && 'text-primary')} />
                {!isCollapsed && (
                  <span className="truncate animate-in fade-in slide-in-from-left-2 duration-300">
                    {item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2 border-t pt-4">
          {!isCollapsed && (
            <div className="px-3 py-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                System
              </p>
            </div>
          )}
          <Link
            href="/settings"
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-accent hover:text-accent-foreground',
              isCollapsed && 'justify-center px-2',
            )}
            title={isCollapsed ? 'General Settings' : undefined}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!isCollapsed && (
              <span className="truncate animate-in fade-in slide-in-from-left-2 duration-300">
                General Settings
              </span>
            )}
          </Link>

          <button
            onClick={() => handleLogout()}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm cursor-pointer font-medium duration-300  text-gray-500 transition-all hover:bg-red-50 hover:text-red-500',
              isCollapsed && 'justify-center px-2',
            )}
            title={isCollapsed ? 'Logout' : undefined}
          >
            <LogOutIcon className="h-4 w-4 shrink-0" />
            {!isCollapsed && (
              <span className="truncate animate-in fade-in slide-in-from-left-2 duration-300">
                Logout
              </span>
            )}
          </button>

          <div className={cn('flex', isCollapsed ? 'justify-center' : 'px-1')}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className={cn(
                'hidden lg:flex items-center gap-3 w-full active:scale-95 transition-all duration-200 cursor-pointer group ',
                isCollapsed ? 'justify-center px-0' : 'justify-start px-2',
              )}
            >
              {isCollapsed ? (
                <div className="flex flex-col items-center gap-1">
                  <ChevronRight className="size-4 text-gray-500 group-hover:text-gray-800 transition-all duration-300 " />
                </div>
              ) : (
                <>
                  <ChevronLeft className="size-4 text-gray-500 group-hover:text-gray-800 transition-all duration-300 group-hover:-translate-x-1" />
                  <span className="text-sm font-medium text-gray-500 group-hover:text-gray-800 transition-all duration-300">
                    Zoom Out
                  </span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </aside>
  );
}
