'use client';

import { X } from 'lucide-react';

interface RemoveButtonProps {
  onClick: () => void;
  title?: string;
}

export default function RemoveButton({ onClick, title = 'Remove item' }: RemoveButtonProps) {
  return (
    <button
      onClick={onClick}
      className="w-7 h-7 flex items-center justify-center rounded-full border-2 border-gray-200 text-gray-400 hover:text-pink-600 hover:border-pink-600 transition-all duration-300 ease-in-out group/remove cursor-pointer"
      aria-label={title}
      title={title}
    >
      <X size={12} strokeWidth={4} className="group-hover/remove:scale-110 transition-transform" />
    </button>
  );
}
