'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useUnreadNotificationCount } from '@/app/hooks/useNotifications';
import { cn } from '@/lib/utils';
import { Bell, ChevronRight, MapPin, Package, Settings, Star, UserCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const sidebarItems = [
  {
    title: 'Profile',
    href: '/profile',
    icon: UserCircle,
  },
  {
    title: 'Addresses',
    href: '/profile/address',
    icon: MapPin,
  },
  {
    title: 'Orders',
    href: '/profile/orders',
    icon: Package,
  },
  {
    title: 'Wishlist',
    href: '/profile/wishlist',
    icon: Star,
  },
  {
    title: 'Notifications',
    href: '/profile/notifications',
    icon: Bell,
  },
  {
    title: 'Settings',
    href: '/profile/settings',
    icon: Settings,
  },
];

export function ProfileShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !isAuthenticated) {
      router.push('/login');
    }
  }, [mounted, isAuthenticated, router]);

  // Prevent flashing content for guests
  if (!mounted || !isAuthenticated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-zinc-50/50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-400 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-zinc-50/50">
      <div className="mx-auto max-w-screen-2xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="hidden w-full shrink-0 lg:block lg:w-72">
            <div className="sticky top-24 rounded-sm border border-zinc-100 bg-white p-2.5 shadow-xs">
              <nav className="space-y-1">
                {sidebarItems.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== '/profile' && pathname.startsWith(`${item.href}/`));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'group flex items-center  font-semibold text-sm justify-between rounded-md px-4 py-3 transition-all duration-300',
                        isActive
                          ? 'bg-primary-50 text-primary-400'
                          : 'text-gray-500 hover:bg-primary-50 hover:text-primary-400',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon
                          size={20}
                          className={cn(
                            'transition-colors',
                            isActive
                              ? 'text-primary-400'
                              : 'text-gray-400 group-hover:text-primary-400',
                          )}
                        />
                        <span className="text-sm">{item.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.href === '/profile/notifications' && unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-400 px-1.5 text-[10px] font-bold text-white">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                        {isActive && <ChevronRight size={16} />}
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          <div className="flex-1 space-y-6 pb-24 lg:pb-0">{children}</div>
        </div>
      </div>

      <nav className="fixed right-1.5 bottom-1.5 left-1.5 z-50 flex items-center justify-between rounded-2xl border border-zinc-100 bg-white/80 px-2 py-2 pb-safe shadow-lg backdrop-blur-xl lg:hidden">
        {sidebarItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/profile' && pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 transition-all duration-300',
                isActive ? 'text-primary-400' : 'text-zinc-400 hover:text-zinc-600',
              )}
            >
              <div className="relative">
                <div
                  className={cn(
                    'rounded-xl p-1 transition-all duration-300',
                    isActive ? 'bg-primary-50' : 'bg-transparent',
                  )}
                >
                  <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                {item.href === '/profile/notifications' && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-400 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span
                className={cn(
                  'w-full truncate text-center text-[9px] font-semibold tracking-tight uppercase',
                  isActive ? 'opacity-100' : 'opacity-60',
                )}
              >
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
