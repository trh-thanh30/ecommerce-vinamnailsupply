'use client';

import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Info } from 'lucide-react';

type ShippingGuideDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ShippingGuideDialog({ open, onOpenChange }: ShippingGuideDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-dvh max-h-dvh w-screen max-w-none overflow-y-auto rounded-none border-0 px-5 pb-5 pt-8 sm:h-auto sm:max-h-[85vh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:rounded-lg sm:border sm:p-6">
        <DialogHeader>
          <DialogTitle>UK shipping setup guide</DialogTitle>
          <DialogDescription>
            Configure shipping in this order: zones, carriers, services, rates, then free shipping.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 pb-6 text-sm">
          <GuideBlock
            title="1. Postcode Zones"
            items={[
              'Name: readable zone name, for example Mainland UK or Highlands.',
              'Code: stable internal code, for example UK_MAINLAND.',
              'Country: country code used for matching. Current quote flow uses UK.',
              'Postcode prefix: prefix matched against the customer postcode, for example SW, AB, BT.',
              'Use * as a fallback zone when no more specific postcode prefix matches.',
            ]}
          />
          <GuideBlock
            title="2. Carriers"
            items={[
              'Carrier is the delivery company, for example Royal Mail or DPD.',
              'Code should be unique and short, for example ROYAL_MAIL or DPD.',
            ]}
          />
          <GuideBlock
            title="3. Services"
            items={[
              'Service belongs to a carrier, for example Tracked 48, Next Day, Local Courier.',
              'Liquid support controls whether gel/liquid products can use this service.',
              'Flammable support controls whether restricted flammable products can use this service.',
            ]}
          />
          <GuideBlock
            title="4. Rates"
            items={[
              'A rate is the final price lookup: zone + service + parcel type + weight band.',
              'Parcel type must match product parcel_type: LETTER, LARGE_LETTER, or SMALL_PARCEL.',
              'Weight from/to are chargeable weight bands in kg.',
              'Price is the amount charged for that exact band.',
            ]}
          />
          <GuideBlock
            title="5. Free Shipping"
            items={[
              'Use Create Free Shipping on the Shipping page to add a new order-value rule.',
              'Use View All History to list previous rules, edit them, delete them, or set one as default.',
              'Enable rule controls whether cart/order-value free shipping is active.',
              'Minimum order value is the selected cart subtotal required to unlock free shipping.',
              'Only the default free shipping rule is used by cart quotes and checkout.',
              'Products marked No free shipping are excluded from this automatic free shipping rule.',
            ]}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ShippingGuideButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full items-center gap-2 sm:w-auto"
      onClick={onClick}
    >
      <Info className="h-4 w-4" />
      Guide
    </Button>
  );
}

function GuideBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="space-y-2">
      <h3 className="font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
