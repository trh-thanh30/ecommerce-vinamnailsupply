'use client';
import { User } from 'lucide-react';
import Link from 'next/link';

export default function UserMenu() {
  return (
    <Link
      href="/login"
      className="flex items-center gap-2 group cursor-pointer border-none bg-transparent p-0 outline-none"
    >
      <div className="p-2 text-gray-600 group-hover:text-pink-500 transition-all ease-in-out group-hover:scale-110 rounded-full group-hover:bg-pink-50">
        <User
          size={24}
          strokeWidth={1.5}
          className="group-hover:fill-pink-500 group-hover:stroke-pink-500 transition-all  ease-in-out "
        />
      </div>
    </Link>
  );
}
