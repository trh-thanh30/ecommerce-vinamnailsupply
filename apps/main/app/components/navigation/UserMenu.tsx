'use client';
import { User as UserIcon, LogOut, UserCircle, Package, Settings, Star } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { useAuth } from '../../hooks/useAuth';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';

export default function UserMenu() {
  const { user, isAuthenticated } = useAuthStore();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  let timeoutId: NodeJS.Timeout;

  const handleMouseEnter = () => {
    clearTimeout(timeoutId);
    setOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutId = setTimeout(() => {
      setOpen(false);
    }, 150); // Delay 150ms trước khi đóng để tránh chớp tắt
  };

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        className="flex items-center gap-2 group cursor-pointer border-none bg-transparent p-0 outline-none"
      >
        <div className="p-2 text-gray-600 group-hover:text-pink-500 transition-all ease-in-out group-hover:scale-110 rounded-full group-hover:bg-pink-50">
          <UserIcon
            size={24}
            strokeWidth={1.5}
            className="group-hover:fill-pink-500 group-hover:stroke-pink-500 transition-all ease-in-out"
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
          <button className="flex items-center gap-2 group cursor-pointer border-none bg-transparent p-0 outline-none animate-in fade-in zoom-in duration-500">
            <Avatar className="h-9 w-9 border-2 border-transparent group-hover:border-pink-500 group-hover:shadow-md group-hover:shadow-pink-500/20 transition-all duration-300">
              <AvatarImage src={user?.avatar_url} alt={userName} className="object-cover" />
              <AvatarFallback className="bg-pink-100 text-pink-600 font-bold text-xs">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          </button>
        </PopoverTrigger>
        <PopoverContent
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="w-64 p-2 shadow-2xl border-zinc-100 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300"
          align="end"
        >
          <div className="p-3 mb-2 border-b border-zinc-50">
            <p className="text-sm font-bold text-zinc-900 truncate">{userName}</p>
            <p className="text-xs text-zinc-500 truncate">{user?.email}</p>
          </div>

          <div className="space-y-1">
            <Link
              href="/profile"
              className="flex items-center gap-3 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 rounded-lg transition-colors group"
            >
              <UserCircle size={18} className="text-zinc-400 group-hover:text-pink-500" />
              Profile
            </Link>
            <Link
              href="/profile/orders"
              className="flex items-center gap-3 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 rounded-lg transition-colors group"
            >
              <Package size={18} className="text-zinc-400 group-hover:text-pink-500" />
              My Orders
            </Link>
            <Link
              href="/profile/wishlist"
              className="flex items-center gap-3 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 rounded-lg transition-colors group"
            >
              <Star size={18} className="text-zinc-400 group-hover:text-pink-500" />
              My Wishlist
            </Link>
            <Link
              href="/profile/settings"
              className="flex items-center gap-3 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 rounded-lg transition-colors group"
            >
              <Settings size={18} className="text-zinc-400 group-hover:text-pink-500" />
              Settings
            </Link>
          </div>
          <div className="mt-2 pt-2 border-t border-zinc-50">
            <button
              onClick={() => logout()}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors group"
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
