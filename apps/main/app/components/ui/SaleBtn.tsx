interface SaleBtnProps {
  text?: string;
  className?: string;
}

export default function SaleBtn({ text = 'SALE', className = '' }: SaleBtnProps) {
  return (
    <div
      className={`group absolute left-2 top-2 z-20 flex max-w-[calc(100%-3.75rem)] items-center gap-1.5 rounded-full border border-primary-400/30 bg-white p-1 pr-2 shadow-sm shadow-primary-100 backdrop-blur-md transition-all duration-300 hover:bg-white sm:left-3 sm:top-3 sm:gap-2 sm:pr-3 ${className}`}
    >
      <div className="relative flex h-4 w-4 shrink-0 items-center justify-center sm:h-5 sm:w-5">
        <div className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary-400 opacity-40"></div>
        <div className="relative inline-flex h-2 w-2 rounded-full bg-primary-400 shadow-[0_0_8px_rgba(253,129,192,0.8)] sm:h-2.5 sm:w-2.5"></div>
      </div>
      <span className="min-w-0 truncate text-[9px] font-medium uppercase leading-none tracking-[0.1em] text-primary-400 sm:text-[10px] sm:tracking-[0.15em]">
        {text}
      </span>
    </div>
  );
}
