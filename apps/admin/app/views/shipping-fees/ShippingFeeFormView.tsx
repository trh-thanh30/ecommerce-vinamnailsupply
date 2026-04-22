'use client';

import { useShippingFee } from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { Skeleton } from '@repo/ui/skeleton';
import { ShippingFeeForm } from '../../features/shipping-fees/components/ShippingFeeForm';

interface ShippingFeeFormViewProps {
  feeId?: string;
  mode?: 'create' | 'edit';
}

export function ShippingFeeFormView({ feeId, mode = 'create' }: ShippingFeeFormViewProps) {
  const { data, isLoading } = useShippingFee(feeId ?? '');
  console.log(data);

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
        <Skeleton className="h-75 w-full" />
        <Skeleton className="h-50 w-full" />
      </div>
    );
  }

  const initialData = {
    ...data,
    area: data?.area ?? '',
    base_fee: Number(data?.base_fee ?? 0),
    per_km_fee: Number(data?.per_km_fee ?? 0),
    free_above: Number(data?.free_above ?? 0),
    min_distance: Number(data?.min_distance ?? 0),
    max_distance: Number(data?.max_distance ?? 0),
    cod_enabled: data?.cod_enabled ?? false,
    cod_min_order_value: Number(data?.cod_min_order_value ?? 0),
    cod_max_order_value: Number(data?.cod_max_order_value ?? 0),
  };

  return <ShippingFeeForm feeId={feeId} initialData={initialData} mode={mode} />;
}
