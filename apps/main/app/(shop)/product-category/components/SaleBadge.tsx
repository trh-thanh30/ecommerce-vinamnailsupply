interface SaleBadgeProps {
  discount?: number;
}

export default function SaleBadge({ discount }: SaleBadgeProps) {
  if (!discount) return null;

  return (
    <div className="absolute left-3 top-3 z-10 w-10 h-10 bg-pink-500 rounded-full flex items-center justify-center text-[10px] font-medium text-white shadow-lg">
      -{discount}%
    </div>
  );
}
