'use client';

import ListLayOut from '@/app/components/layout/list';
import { shippingKeys } from '@/app/features/shipping-fees/api/shipping-fee.api';
import { ShippingFeeTable } from '@/app/features/shipping-fees/components/ShippingFeeTable';
import { ShippingSettingsSummary } from '@/app/features/shipping-fees/components/ShippingSettingsPanel';
import {
  ShippingGuideButton,
  ShippingGuideDialog,
} from '@/app/features/shipping-fees/components/ShippingGuideDialog';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export function ShippingFeeListView() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: shippingKeys.all });
    setIsRefreshing(false);
  };

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Shipping</h2>
            <p className="text-muted-foreground">
              Manage UK postcode zones, carriers, services, weight-band rates, and free shipping
              rules.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ShippingGuideButton onClick={() => setGuideOpen(true)} />
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
              disabled={isRefreshing}
              onClick={handleRefresh}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/shipping-fees/new" className="w-full sm:w-auto">
              <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                <Plus className="h-4 w-4" />
                Create Shipping
              </Button>
            </Link>
          </div>
        </div>

        <ShippingSettingsSummary />

        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <ShippingFeeTable />
        </div>
      </div>
      <ShippingGuideDialog open={guideOpen} onOpenChange={setGuideOpen} />
    </ListLayOut>
  );
}
