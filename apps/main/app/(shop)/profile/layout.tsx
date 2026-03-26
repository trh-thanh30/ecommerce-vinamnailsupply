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
    title: 'My Orders',
    href: '/profile/orders',
    icon: Package,
  },
  {
    title: 'My Wishlist',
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
    <div className="bg-zinc-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Sidebar */}
          <aside className="w-full md:w-64 shrink-0">
            <div className="bg-white border border-zinc-100 rounded-3xl p-4 shadow-sm sticky top-24">
              <nav className="space-y-1">
                {sidebarItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center justify-between px-4 py-3 rounded-2xl transition-all duration-300 group',
                        isActive
                          ? 'bg-pink-50 text-pink-600 font-bold shadow-sm shadow-pink-100/50'
                          : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900',
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon
                          size={20}
                          className={cn(
                            'transition-colors',
                            isActive ? 'text-pink-600' : 'text-zinc-400 group-hover:text-zinc-600',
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
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
