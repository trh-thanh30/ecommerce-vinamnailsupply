'use client';

import ListLayOut from '@/app/components/layout/list';
import { Button } from '@repo/ui/button';
import { RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { shippingKeys } from '../../features/shipping-fees/api/shipping-fee.api';
import { useState } from 'react';
import { cn } from '@repo/ui/lib/utils';
import { ShippingFeeTable } from '../../features/shipping-fees/components/ShippingFeeTable';

export function ShippingFeeListView() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: shippingKeys.all });
    setIsRefreshing(false);
  };

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6 h-full">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Shipping</h2>
            <p className="text-sm text-muted-foreground">
              Manage UK postcode zones, carriers, services, and weight-band rates.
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
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <ShippingFeeTable />
        </div>
      </div>
    </ListLayOut>
  );
}
