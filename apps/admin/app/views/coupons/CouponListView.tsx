'use client';

import ListLayOut from '@/app/components/layout/list';
import { ResetRefreshButton } from '@/app/components/data-table/ResetRefreshButton';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { Button } from '@repo/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { CouponTable } from '../../features/coupons/components/CouponTable';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { couponKeys } from '../../features/coupons/api/coupon.api';

export function CouponListView() {
  const queryClient = useQueryClient();
  const controls = useTableControls();
  const isFetching = useIsFetching({ queryKey: couponKeys.lists() }) > 0;

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Coupons</h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">
              Manage discount codes and promotional offers from this central dashboard.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ResetRefreshButton
              onReset={controls.resetAll}
              isFetching={isFetching}
              onRefresh={() =>
                queryClient.invalidateQueries(
                  { queryKey: couponKeys.lists() },
                  { throwOnError: true },
                )
              }
            />
            <Link href="/coupons/new" className="w-full sm:w-auto">
              <Button
                size="sm"
                className="h-9 w-full flex items-center gap-2 cursor-pointer sm:w-auto"
              >
                <Plus className="h-4 w-4" /> Create Coupon
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-auto flex flex-col">
          <CouponTable controls={controls} />
        </div>
      </div>
    </ListLayOut>
  );
}
