'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserCircle, Package, Settings, ChevronRight, Star, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    title: 'Settings',
    href: '/profile/settings',
    icon: Settings,
  },
];

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="bg-zinc-50/50 min-h-screen relative">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <aside className="hidden md:block w-full md:w-72 shrink-0">
            <div className="bg-white border border-zinc-100 rounded-sm p-2.5 shadow-xs sticky top-24">
              <nav className="space-y-1">
                {sidebarItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center justify-between px-4 py-3 rounded-md transition-all duration-300 group',
                        isActive
                          ? 'bg-primary-50 text-primary-400 font-semibold'
                          : 'text-zinc-500 hover:bg-zinc-50 hover:text-primary-400',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon
                          size={20}
                          className={cn(
                            'transition-colors',
                            isActive
                              ? 'text-primary-400'
                              : 'text-zinc-400 group-hover:text-primary-400',
                          )}
                        />
                        <span className="text-sm">{item.title}</span>
                      </div>
                      {isActive && <ChevronRight size={16} />}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 space-y-6 pb-24 md:pb-0">{children}</div>
        </div>
      </div>

      {/* Mobile Bottom Navigation - Highly accessible "Jump Fast" menu */}
      <nav className="md:hidden fixed bottom-1.5 left-1.5 right-1.5 bg-white/80 backdrop-blur-xl border border-zinc-100 px-2 py-2 pb-safe flex justify-between items-center z-50 shadow-lg rounded-2xl">
        {sidebarItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-1 rounded-xl transition-all duration-300 flex-1 min-w-0',
                isActive ? 'text-primary-400' : 'text-zinc-400 hover:text-zinc-600',
              )}
            >
              <div
                className={cn(
                  'p-1 rounded-xl transition-all duration-300',
                  isActive ? 'bg-primary-50' : 'bg-transparent',
                )}
              >
                <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span
                className={cn(
                  'text-[9px] font-semibold uppercase tracking-tight truncate w-full text-center',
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
