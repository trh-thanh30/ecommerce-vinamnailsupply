'use client';

import ListLayOut from '@/app/components/layout/list';
import { Button } from '@repo/ui/button';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { shippingFeeKeys } from '../../features/shipping-fees/api/shipping-fee.api';
import { useState } from 'react';
import { cn } from '@repo/ui/lib/utils';
import { ShippingFeeTable } from '../../features/shipping-fees/components/ShippingFeeTable';

export function ShippingFeeListView() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: shippingFeeKeys.all });
    setIsRefreshing(false);
  };

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6 h-full">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Shipping Fees</h2>
            <p className="text-sm text-muted-foreground">
              Manage regional shipping rates and distance fees.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex-1 items-center gap-2 cursor-pointer sm:flex-none"
              disabled={isRefreshing}
              onClick={handleRefresh}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/shipping-fees/new" className="flex-1 sm:flex-none">
              <Button className="w-full flex items-center justify-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" /> Add Rate
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <ShippingFeeTable />
        </div>
      </div>
    </ListLayOut>
  );
}
