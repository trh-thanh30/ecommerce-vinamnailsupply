'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description: React.ReactNode;
  icon: LucideIcon;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon: Icon,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'relative overflow-hidden py-24 px-8 text-center bg-linear-to-b from-[#fffefe] to-[#fffafa] border border-primary-50/50 rounded-[3rem] shadow-2xl shadow-primary-100/20',
        className,
      )}
    >
      {/* Soft decorative background glows */}
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary-100/20 rounded-full blur-[100px]" />
      <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-primary-50/30 rounded-full blur-[80px]" />

      <div className="relative z-10 flex flex-col items-center">
        {/* Multi-layered Premium Icon Container */}
        <div className="relative mb-10 group">
          {/* Pulse animation for a "life-like" feel */}
          <div className="absolute inset-0 bg-primary-200 rounded-full blur-3xl opacity-20 group-hover:opacity-40 animate-pulse transition-opacity duration-1000" />

          <div className="relative w-28 h-28 bg-linear-to-br from-primary-100/50 via-white to-primary-50/30 p-1 rounded-full shadow-lg shadow-primary-50 ring-1 ring-primary-200/50">
            <div className="w-full h-full bg-white rounded-full flex items-center justify-center shadow-inner border border-white">
              <Icon
                size={48}
                className="text-primary-500 drop-shadow-[0_2px_4px_rgba(236,72,153,0.2)] transition-all duration-700 group-hover:scale-110 group-hover:rotate-6"
                strokeWidth={1.2}
              />
            </div>
          </div>

          {/* Sweet "badge" style dot */}
          <div className="absolute bottom-1 right-1 w-7 h-7 bg-primary-500 border-[5px] border-white rounded-full shadow-md z-20" />
        </div>

        <h3 className="text-2xl md:text-4xl font-semibold text-primary-500 tracking-tight mb-4 drop-shadow-sm">
          {title}
        </h3>

        <p className="w-full max-w-full sm:max-w-md mx-auto mb-12 text-sm text-zinc-500/80 leading-relaxed break-words [overflow-wrap:anywhere]">
          {description}
        </p>

        {action && (
          <button
            onClick={action.onClick}
            className="group relative overflow-hidden px-12 py-4 bg-primary-500 text-white font-black rounded-full transition-all duration-500 hover:bg-primary-600 hover:scale-[1.05] hover:shadow-2xl hover:shadow-primary-400/40 active:scale-[0.98] shadow-xl shadow-primary-500/20 uppercase tracking-[0.25em] text-[11px]"
          >
            <span className="relative z-10">{action.label}</span>
            {/* Shimmer effect */}
            <div className="absolute inset-0 w-1/2 h-full bg-white/20 -skew-x-45 -translate-x-[150%] group-hover:translate-x-[250%] transition-transform duration-1000" />
          </button>
        )}
      </div>
    </div>
  );
};

export default EmptyState;
