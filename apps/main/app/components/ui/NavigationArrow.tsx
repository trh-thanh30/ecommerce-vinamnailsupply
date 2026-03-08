'use client';

interface NavigationArrowProps {
  direction: 'left' | 'right';
  onClick: () => void;
}

export default function NavigationArrow({ direction, onClick }: NavigationArrowProps) {
  const isLeft = direction === 'left';

  return (
    <button
      onClick={onClick}
      className={`absolute ${
        isLeft
          ? 'left-4 -translate-x-12 group-hover:translate-x-0'
          : 'right-4 translate-x-12 group-hover:translate-x-0'
      } top-1/2 -translate-y-1/2 z-10 opacity-0 group-hover:opacity-100 transition-all duration-500 border-2 border-white/50 bg-black/10 backdrop-blur-sm hover:bg-[#FF81C1] hover:border-[#FF81C1] hover:scale-110 active:scale-95 text-white w-12 h-12 flex items-center justify-center rounded-full shadow-xl cursor-pointer`}
      aria-label={`Go to ${direction} slide`}
    >
      <svg className="w-6 h-6 fill-current" viewBox="0 0 100 100">
        <path
          d="M 10,50 L 60,100 L 70,90 L 30,50 L 70,10 L 60,0 Z"
          transform={isLeft ? '' : 'translate(100, 100) rotate(180)'}
        />
      </svg>
    </button>
  );
}
