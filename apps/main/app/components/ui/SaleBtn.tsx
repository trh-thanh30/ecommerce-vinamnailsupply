import React from 'react';

interface SaleBtnProps {
  text?: string;
  className?: string;
}

export default function SaleBtn({ text = 'SALE', className = '' }: SaleBtnProps) {
  return (
    <div
      className={`absolute top-3 left-3 z-20 flex items-center gap-2 bg-white/60 backdrop-blur-md border border-color-primary-400/30 rounded-full p-1 pr-3 shadow-[0_4px_15px_rgba(253,129,192,0.2)] group hover:bg-white transition-all duration-300 ${className}`}
    >
      <div className="relative flex h-5 w-5 items-center justify-center">
        <div className="absolute inline-flex h-full w-full animate-ping rounded-full bg-color-primary-400 opacity-40"></div>
        <div className="relative inline-flex h-2.5 w-2.5 rounded-full bg-color-primary-400 shadow-[0_0_8px_rgba(253,129,192,0.8)]"></div>
      </div>
      <span className="text-color-primary-400 text-[10px] font-black uppercase tracking-[0.15em] leading-none">
        {text}
      </span>
    </div>
  );
}
