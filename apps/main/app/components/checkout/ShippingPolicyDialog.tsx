'use client';

import { shippingApi } from '@/app/api/shipping.api';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { CircleHelp } from 'lucide-react';
import type { ReactNode } from 'react';

type ShippingSetting = Awaited<ReturnType<typeof shippingApi.getSetting>>;

type ShippingPolicyDialogProps = {
  setting?: ShippingSetting;
};

export function ShippingPolicyDialog({ setting }: ShippingPolicyDialogProps) {
  const regularFee = formatMoney(setting?.regular_shipping_fee);
  const regularThreshold = formatMoney(
    setting?.regular_free_shipping_min_order_value ?? setting?.free_shipping_min_order_value,
  );
  const liquidFee = formatMoney(setting?.liquid_shipping_fee_per_package);
  const liquidUnits = formatNumber(setting?.liquid_units_per_package);
  const combineRegularFee = setting?.combine_regular_fee_with_measured ?? false;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="h-5 w-5 rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-primary-400"
          aria-label="View shipping policy"
        >
          <CircleHelp className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] w-[calc(100vw-2rem)] overflow-y-auto rounded-none border-zinc-100 bg-white p-0 sm:max-w-2xl sm:rounded-md">
        <DialogHeader className="border-b border-zinc-100 px-5 py-5 text-left sm:px-6">
          <DialogTitle className="text-base font-semibold uppercase tracking-[0.18em] text-primary-400">
            Shipping Policy
          </DialogTitle>
          <DialogDescription className="text-sm text-zinc-500">
            Shipping charges are calculated and displayed at checkout.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-5 py-5 text-sm leading-6 text-zinc-600 sm:px-6">
          <PolicySection title="Regular Products">
            <p>
              Regular products use the active flat shipping policy. The current regular shipping fee
              is {regularFee}, and eligible regular products qualify for free regular shipping from{' '}
              {regularThreshold}.
            </p>
            <p>
              Products marked as not eligible for free shipping will still be charged shipping even
              when the order reaches the free shipping threshold.
            </p>
          </PolicySection>

          <PolicySection title="Liquid Products">
            <p>
              Liquid products are charged separately by package instead of product weight. The
              current liquid charge is {liquidFee} per package, with up to {liquidUnits} liquid
              units in each package.
            </p>
            <p>
              Liquid product values still count toward the order subtotal used for regular free
              shipping eligibility.
            </p>
          </PolicySection>

          <PolicySection title="Bulky And Restricted Products">
            <p>
              Big size and flammable products may use measured shipping based on destination,
              carrier service, parcel type, weight, or dimensions. If measurements are missing, a
              shipping quote may not be available until the product data is completed.
            </p>
          </PolicySection>

          <PolicySection title="Mixed Orders">
            <p>
              Mixed orders can include regular, liquid, and measured-shipping products. Liquid
              package charges and measured shipping charges are added where applicable.
            </p>
            <p>
              {combineRegularFee
                ? 'For mixed measured-shipping orders, regular flat shipping can also be added when regular products are not eligible for free shipping.'
                : 'For mixed measured-shipping orders, regular flat shipping is not added on top of measured shipping by default.'}
            </p>
          </PolicySection>

          <PolicySection title="Dispatch And Delivery">
            <p>
              Orders are processed on business days. Delivery estimates and available services may
              vary by destination and product restrictions.
            </p>
            <p>
              Please make sure your delivery address is accurate before placing the order. If an
              item arrives damaged or incomplete, contact us after delivery so the issue can be
              reviewed.
            </p>
          </PolicySection>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-900">{title}</h4>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function formatMoney(value?: number | string | null) {
  if (value === undefined || value === null) return 'the configured amount';

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `£${numericValue.toFixed(2)}` : 'the configured amount';
}

function formatNumber(value?: number | string | null) {
  if (value === undefined || value === null) return 'the configured number of';

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toLocaleString() : 'the configured number of';
}
