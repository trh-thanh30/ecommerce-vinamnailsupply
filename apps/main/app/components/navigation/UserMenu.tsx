'use client';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useAuth } from '@/app/hooks/useAuth';
import { useUnreadNotificationCount } from '@/app/hooks/useNotifications';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Bell, LogOut, Package, Settings, Star, UserCircle, User as UserIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';

const menuItems = [
  {
    href: '/profile',
    label: 'Profile',
    icon: UserCircle,
  },
  {
    href: '/profile/orders',
    label: 'My Orders',
    icon: Package,
  },
  {
    href: '/profile/wishlist',
    label: 'My Wishlist',
    icon: Star,
  },
  {
    href: '/profile/notifications',
    label: 'Notifications',
    icon: Bell,
  },
  {
    href: '/profile/settings',
    label: 'Settings',
    icon: Settings,
  },
];

export default function UserMenu() {
  const pathName = usePathname();
  const { user, isAuthenticated } = useAuthStore();
  const { logout } = useAuth();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [open, setOpen] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 150); // Delay 150ms trước khi đóng để tránh chợp tắt
  };

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        className="flex items-center gap-2 group cursor-pointer border-none bg-transparent p-0 outline-none"
        aria-label="Login to your account"
      >
        <div className="p-2 text-gray-500 group-hover:text-primary-400 transition-all ease-in-out group-hover:scale-110 rounded-full group-hover:bg-primary-50">
          <UserIcon
            size={24}
            strokeWidth={1.5}
            className="group-hover:fill-primary-50/10 transition-all ease-in-out"
          />
        </div>
      </Link>
    );
  }

  const userName = user?.full_name || user?.username || 'User';
  const userInitials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase();

  return (
    <div onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} className="relative">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Link
            href="/profile"
            className="flex items-center gap-2 group cursor-pointer border-none bg-transparent p-0 outline-none animate-in fade-in zoom-in duration-500"
            aria-label="Open your account"
          >
            <span className="relative">
              <Avatar
                className={`h-10 w-10  group-hover:border-primary-200 group-hover:shadow-md group-hover:shadow-primary-200/10 transition-all duration-300 ${pathName.includes('profile') && 'border-primary-200  shadow-md shadow-primary-200/10 '}`}
              >
                <AvatarImage
                  src={user?.avatar_url || undefined}
                  alt={userName}
                  className="object-cover"
                />
                <AvatarFallback
                  className={`border border-gray-100 bg-white hover:bg-primary-50 hover:text-primary-400 hover:border-primary-50 transition-colors duration-300 ${pathName.includes('profile') && 'bg-primary-50  text-primary-400 border-primary-50'}`}
                >
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-400 px-1 text-[9px] font-bold text-white shadow-sm ring-2 ring-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </span>
          </Link>
        </PopoverTrigger>
        <PopoverContent
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="w-74 p-2.5 shadow-2xl border-gray-200 bg-white rounded-md animate-in fade-in slide-in-from-top-2 duration-300"
          align="end"
        >
          <div className="p-3 mb-2 border-b border-gray-50">
            <p className="text-sm font-semibold text-gray-500 truncate uppercase tracking-widest">
              {userName}
            </p>
            <p className="text-sm text-gray-500 truncate font-semibold uppercase tracking-tighter">
              {user?.email}
            </p>
          </div>

          <div className="space-y-1">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex outline-none items-center justify-between gap-5 px-3 py-2 text-sm font-semibold text-gray-900/60 hover:bg-primary-50 hover:text-primary-400 rounded-md transition-colors group"
              >
                <span className="flex items-center gap-5">
                  <item.icon size={18} className="text-gray-900/60 group-hover:text-primary-400" />
                  {item.label}
                </span>
                {item.href === '/profile/notifications' && unreadCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-400 px-1.5 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            ))}
          </div>
          <div className="mt-2 pt-2 border-t border-gray-400/30">
            <button
              onClick={() => logout()}
              className="flex outline-none items-center gap-5 w-full px-3 py-2 text-sm font-semibold text-red-500/80 hover:bg-red-50 hover:text-red-600 rounded-md transition-colors group uppercase tracking-widest"
            >
              <LogOut size={18} className="group-hover:translate-x-1 transition-transform" />
              Logout
            </button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
