'use client';

import ListLayOut from '@/app/components/layout/list';
import { Button } from '@repo/ui/button';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { CouponTable } from '../../features/coupons/components/CouponTable';
import { useQueryClient } from '@tanstack/react-query';
import { couponKeys } from '../../features/coupons/api/coupon.api';
import { useState } from 'react';
import { cn } from '@repo/ui/lib/utils';

export function CouponListView() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: couponKeys.all });
    setIsRefreshing(false);
  };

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
            <Button
              variant="outline"
              size="sm"
              className={cn(
                'h-9 w-full border-dashed font-semibold transition-all hover:border-solid hover:bg-accent/50 sm:w-auto',
                isRefreshing && 'bg-accent',
              )}
              disabled={isRefreshing}
              onClick={handleRefresh}
            >
              <RefreshCw className={cn('h-4 w-4 mr-2', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Reset & Sync'}
            </Button>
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
          <CouponTable />
        </div>
      </div>
    </ListLayOut>
  );
}
