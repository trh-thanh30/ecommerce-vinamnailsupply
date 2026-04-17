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
      <div className="flex flex-col gap-6 h-full overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Coupons</h2>
            <p className="text-muted-foreground">Manage discount codes and promotional offers.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex items-center gap-2 cursor-pointer"
              disabled={isRefreshing}
              onClick={handleRefresh}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/coupons/new">
              <Button className="flex items-center gap-2 cursor-pointer">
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
