'use client';

import { useCoupon } from '@/app/features/coupons/hooks/use-coupons';
import { Skeleton } from '@repo/ui/skeleton';
import { CouponForm } from '../../features/coupons/components/CouponForm';

interface CouponFormViewProps {
  couponId?: string;
  mode?: 'create' | 'edit';
}

export function CouponFormView({ couponId, mode = 'create' }: CouponFormViewProps) {
  const { data, isLoading } = useCoupon(couponId ?? '');

  if (isLoading && mode === 'edit') {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
        <Skeleton className="h-100 w-full" />
        <Skeleton className="h-75 w-full" />
      </div>
    );
  }

  const initialData = data
    ? {
        ...data,
        product_ids: data.products?.map((p) => p.id) || [],
        selected_products:
          data.products?.map((product) => ({
            id: product.id,
            name: product.name,
          })) || [],
        category_ids: data.categories?.map((c) => c.id) || [],
        quantity_tiers:
          data.quantity_tiers?.map((tier) => ({
            min_quantity: tier.min_quantity,
            discount_value: tier.discount_value,
            max_discount: tier.max_discount,
          })) || [],
        allow_coupon_stacking: data.allow_coupon_stacking ?? false,
        allow_loyalty_stacking: data.allow_loyalty_stacking ?? false,
        // Format dates for datetime-local input
        start_at: data.start_at ? new Date(data.start_at).toISOString().slice(0, 16) : null,
        end_at: data.end_at ? new Date(data.end_at).toISOString().slice(0, 16) : null,
      }
    : undefined;

  return <CouponForm couponId={couponId} initialData={initialData} mode={mode} />;
}
