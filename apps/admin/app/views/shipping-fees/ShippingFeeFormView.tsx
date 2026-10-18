'use client';

import {
  RateForm,
  type ShippingConfigActionContext,
  ShippingConfigTabs,
} from '@/app/features/shipping-fees/components/ShippingConfigDialogs';
import {
  useShippingCarriers,
  useShippingRates,
  useShippingServices,
  useShippingZones,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Skeleton } from '@repo/ui/skeleton';
import { ChevronLeft, MoreHorizontal, Save } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ShippingFeeFormView({
  feeId,
  mode = 'create',
}: {
  feeId?: string;
  mode?: 'create' | 'edit';
}) {
  const router = useRouter();
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [actionContext, setActionContext] = useState<ShippingConfigActionContext>({
    tab: 'rate',
    mode: 'create',
  });
  const { data: zones = [], isLoading: isLoadingZones } = useShippingZones();
  const { data: carriers = [], isLoading: isLoadingCarriers } = useShippingCarriers();
  const { data: services = [], isLoading: isLoadingServices } = useShippingServices();
  const { data: rates = [], isLoading: isLoadingRates } = useShippingRates();

  const isEditMode = mode === 'edit';
  const isLoading =
    isLoadingZones || isLoadingServices || (isEditMode ? isLoadingRates : isLoadingCarriers);
  const rate = isEditMode && feeId ? rates.find((item) => item.id === feeId) : undefined;

  const goBack = () => {
    setIsQuickActionOpen(false);
    router.push('/shipping-fees');
  };

  const currentFormId = isEditMode
    ? 'shipping-edit-rate-form'
    : `shipping-create-${actionContext.tab}-form`;

  const quickSubmitLabel = isEditMode
    ? 'Update rate'
    : `${actionContext.mode === 'edit' ? 'Update' : 'Create'} ${actionContext.tab}`;

  const submitCurrentForm = () => {
    setIsQuickActionOpen(false);
    const form = document.getElementById(currentFormId);

    if (form instanceof HTMLFormElement) {
      form.requestSubmit();
    }
  };

  return (
    <>
      <div
        className={
          isEditMode
            ? 'w-full space-y-4 pb-10 sm:space-y-6'
            : 'mx-auto max-w-4xl space-y-4 pb-10 sm:space-y-6'
        }
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
            >
              <Link href="/shipping-fees">
                <ChevronLeft className="h-4 w-4" />
                Back to shipping rates
              </Link>
            </Button>
            <h2 className="w-full min-w-0 truncate text-xl font-semibold tracking-tight sm:text-2xl">
              {isEditMode ? 'Edit Shipping Rate' : 'Add Shipping'}
            </h2>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="w-full cursor-pointer sm:w-auto"
              type="button"
              onClick={goBack}
            >
              Discard
            </Button>
          </div>
        </div>

        <div className="grid min-w-0 gap-6">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{isEditMode ? 'Rate Details' : 'Shipping Configuration'}</CardTitle>
              <CardDescription>
                {isEditMode
                  ? 'Update the zone, service, parcel type, weight band, or price.'
                  : 'Create zones, carriers, services, and weight-band rates.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : isEditMode && !rate ? (
                <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
                  <p className="text-sm text-muted-foreground">Shipping rate not found.</p>
                  <Button asChild>
                    <Link href="/shipping-fees">Back to Shipping</Link>
                  </Button>
                </div>
              ) : isEditMode && rate ? (
                <RateForm
                  key={rate.id}
                  formId={currentFormId}
                  rate={rate}
                  zones={zones}
                  services={services}
                  onSaved={goBack}
                  onCancel={goBack}
                />
              ) : (
                <ShippingConfigTabs
                  formIdPrefix="shipping-create"
                  zones={zones}
                  carriers={carriers}
                  services={services}
                  onRateSaved={goBack}
                  onCancel={goBack}
                  onActionContextChange={setActionContext}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="fixed bottom-4 right-4 z-20 sm:hidden">
        <Popover open={isQuickActionOpen} onOpenChange={setIsQuickActionOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              size="icon-lg"
              className="h-12 w-12 rounded-full border border-border/60 shadow-lg transition-all duration-200 ease-out active:scale-95 data-[state=open]:rotate-90 data-[state=open]:shadow-xl"
              aria-label="Open quick actions"
            >
              <MoreHorizontal className="h-5 w-5 transition-transform duration-200 ease-out" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            side="top"
            sideOffset={10}
            className="w-56 origin-bottom-right p-2 duration-200 ease-out data-[state=closed]:slide-out-to-bottom-1 data-[state=open]:slide-in-from-bottom-1"
          >
            <div className="space-y-1">
              <Button
                type="button"
                className="w-full justify-start transition-colors duration-150"
                onClick={submitCurrentForm}
              >
                <Save className="h-4 w-4" />
                {quickSubmitLabel}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start transition-colors duration-150"
                onClick={goBack}
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </>
  );
}
