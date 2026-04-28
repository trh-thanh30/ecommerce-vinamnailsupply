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
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>UK shipping setup guide</DialogTitle>
          <DialogDescription>
            Configure shipping in this order: zones, carriers, services, then rates.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm">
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
      className="flex-1 items-center gap-2 sm:flex-none"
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
