'use client';
import { User as UserIcon, LogOut, UserCircle, Package, Settings, Star } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useAuth } from '@/app/hooks/useAuth';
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
        <div className="p-2 text-emerald/40 group-hover:text-emerald transition-all ease-in-out group-hover:scale-110 rounded-full group-hover:bg-emerald/5">
          <UserIcon
            size={28}
            strokeWidth={1.5}
            className="group-hover:fill-emerald/10 transition-all ease-in-out"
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
            <Avatar className="h-10 w-10 border-2 border-[#eaddcf] group-hover:border-emerald/50 group-hover:shadow-md group-hover:shadow-emerald/10 transition-all duration-300">
              <AvatarImage src={user?.avatar_url} alt={userName} className="object-cover" />
              <AvatarFallback className="bg-[#fff9f3] text-emerald/70 font-bold text-sm border border-[#eaddcf]">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          </button>
        </PopoverTrigger>
        <PopoverContent
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          className="w-64 p-2 shadow-2xl border-[#eaddcf] bg-white rounded-2xl animate-in fade-in slide-in-from-top-2 duration-300"
          align="end"
        >
          <div className="p-3 mb-2 border-b border-[#eaddcf]/30">
            <p className="text-sm font-bold text-emerald truncate uppercase tracking-widest">
              {userName}
            </p>
            <p className="text-[10px] text-emerald/40 truncate font-bold uppercase tracking-tighter">
              {user?.email}
            </p>
          </div>

          <div className="space-y-1">
            <Link
              href="/profile"
              className="flex items-center gap-3 px-3 py-2 text-sm font-bold text-emerald/60 hover:bg-[#fff9f3] hover:text-emerald rounded-lg transition-colors group"
            >
              <UserCircle size={18} className="text-emerald/30 group-hover:text-emerald" />
              Profile
            </Link>
            <Link
              href="/profile/orders"
              className="flex items-center gap-3 px-3 py-2 text-sm font-bold text-emerald/60 hover:bg-[#fff9f3] hover:text-emerald rounded-lg transition-colors group"
            >
              <Package size={18} className="text-emerald/30 group-hover:text-emerald" />
              My Orders
            </Link>
            <Link
              href="/profile/wishlist"
              className="flex items-center gap-3 px-3 py-2 text-sm font-bold text-emerald/60 hover:bg-[#fff9f3] hover:text-emerald rounded-lg transition-colors group"
            >
              <Star size={18} className="text-emerald/30 group-hover:text-emerald" />
              My Wishlist
            </Link>
            <Link
              href="/profile/settings"
              className="flex items-center gap-3 px-3 py-2 text-sm font-bold text-emerald/60 hover:bg-[#fff9f3] hover:text-emerald rounded-lg transition-colors group"
            >
              <Settings size={18} className="text-emerald/30 group-hover:text-emerald" />
              Settings
            </Link>
          </div>
          <div className="mt-2 pt-2 border-t border-[#eaddcf]/30">
            <button
              onClick={() => logout()}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm font-bold text-red-500/80 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors group uppercase tracking-widest"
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
