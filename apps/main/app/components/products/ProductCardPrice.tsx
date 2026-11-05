import { formatPrice } from '@/lib/utils';
import { Skeleton } from '@repo/ui/skeleton';

export default function ProductCardPrice({
  price,
  comparePrice,
  showComparePrice,
  isVariantPrice,
  showVatLabel,
  isLoading,
}: {
  price: number;
  comparePrice: number;
  showComparePrice: boolean;
  isVariantPrice: boolean;
  showVatLabel: boolean;
  isLoading: boolean;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-center justify-center gap-1">
      {isLoading ? (
        <Skeleton className="h-6 w-24 rounded-none" />
      ) : (
        <>
          {showComparePrice && (
            <span className="text-[10px] font-medium leading-3 text-gray-900/30 line-through md:text-xs">
              £{formatPrice(comparePrice)}
            </span>
          )}
          <div className="flex max-w-full items-baseline justify-center gap-x-1 whitespace-nowrap md:gap-x-1.5">
            {isVariantPrice && (
              <span className="shrink-0 text-[9px] font-medium uppercase tracking-wider text-gray-900/40 md:text-[10px]">
                From
              </span>
            )}
            <span className="text-lg font-medium leading-6 tracking-tighter text-gray-900 md:text-xl">
              £{formatPrice(price)}
            </span>
            {showVatLabel && (
              <span className="shrink-0 text-[9px] font-medium uppercase tracking-tighter text-gray-900/30 md:text-[10px]">
                inc. VAT
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
