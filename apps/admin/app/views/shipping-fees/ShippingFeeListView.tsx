'use client';

import ListLayOut from '@/app/components/layout/list';
import { shippingKeys } from '@/app/features/shipping-fees/api/shipping-fee.api';
import { ShippingFeeTable } from '@/app/features/shipping-fees/components/ShippingFeeTable';
import { CodPostcodePanel } from '@/app/features/shipping-fees/components/CodPostcodePanel';
import { ShippingSettingsSummary } from '@/app/features/shipping-fees/components/ShippingSettingsPanel';
import {
  ShippingGuideButton,
  ShippingGuideDialog,
} from '@/app/features/shipping-fees/components/ShippingGuideDialog';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { useQueryClient } from '@tanstack/react-query';
import { Banknote, PackageCheck, Plus, RefreshCw, Ruler, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';

type ShippingViewTab = 'regular' | 'measured' | 'cod';

export function ShippingFeeListView() {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ShippingViewTab>('regular');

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
              Manage regular flat shipping and measured shipping rates for liquid, flammable, and
              big size products, plus postcode eligibility for Cash on Delivery.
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
            {activeTab === 'measured' && (
              <Link href="/shipping-fees/new" className="w-full sm:w-auto">
                <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Create Rate
                </Button>
              </Link>
            )}
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as ShippingViewTab)}
          className="flex min-w-0 flex-col gap-4"
        >
          <TabsList className="grid h-auto w-full grid-cols-1 gap-1 p-1 sm:w-fit sm:grid-cols-3">
            <TabsTrigger value="regular" className="gap-2">
              <Truck className="h-4 w-4" />
              Regular Shipping
            </TabsTrigger>
            <TabsTrigger value="measured" className="gap-2">
              <Ruler className="h-4 w-4" />
              Measured Shipping
            </TabsTrigger>
            <TabsTrigger value="cod" className="gap-2">
              <Banknote className="h-4 w-4" />
              COD Postcodes
            </TabsTrigger>
          </TabsList>

          <TabsContent value="regular" className="mt-0 flex min-w-0 flex-col gap-4">
            <ShippingViewNote
              icon={<PackageCheck className="h-4 w-4" />}
              title="Regular products"
              description="Products that are not liquid, flammable, or big size use the flat shipping policy below. They do not need weight or dimensions."
            />
            <ShippingSettingsSummary />
          </TabsContent>

          <TabsContent value="measured" className="mt-0 flex min-w-0 flex-col gap-4">
            <ShippingViewNote
              icon={<Ruler className="h-4 w-4" />}
              title="Measured products"
              description="Liquid, flammable, and big size products use postcode zones, carrier services, parcel type, and chargeable weight rates."
            />
            <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
              <ShippingFeeTable />
            </div>
          </TabsContent>

          <TabsContent value="cod" className="mt-0 flex min-w-0 flex-col gap-4">
            <CodPostcodePanel />
          </TabsContent>
        </Tabs>
      </div>
      <ShippingGuideDialog open={guideOpen} onOpenChange={setGuideOpen} />
    </ListLayOut>
  );
}

function ShippingViewNote({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-md border border-border bg-card px-4 py-3 text-card-foreground">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
