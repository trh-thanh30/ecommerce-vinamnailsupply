'use client';

import type { StorefrontGeneralSettingFormValues } from '@/app/schema/settings.schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Eye, ShoppingBag } from 'lucide-react';
import { Switch } from 'radix-ui';
import { Controller, type UseFormReturn } from 'react-hook-form';

const metrics = [
  {
    name: 'show_product_views',
    label: 'Show product views',
    description: 'Display view counts on product cards and product details.',
    icon: Eye,
  },
  {
    name: 'show_products_sold',
    label: 'Show products sold',
    description: 'Display sold counts on product cards and product details.',
    icon: ShoppingBag,
  },
] as const;

export function StorefrontProductMetricsSection({
  form,
  disabled,
}: {
  form: UseFormReturn<StorefrontGeneralSettingFormValues>;
  disabled: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-medium">Product metrics</CardTitle>
        <CardDescription>
          Apply the same display settings to product cards and product details throughout the
          storefront.
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y">
        {metrics.map(({ name, label, description, icon: Icon }) => (
          <Controller
            key={name}
            name={name}
            control={form.control}
            render={({ field }) => (
              <label className="flex cursor-pointer items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <span className="flex min-w-0 items-start gap-3">
                  <Icon
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-sm text-muted-foreground">{description}</span>
                  </span>
                </span>
                <Switch.Root
                  ref={field.ref}
                  name={field.name}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={disabled}
                  aria-label={label}
                  className="inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-muted-foreground/25 motion-reduce:transition-none"
                >
                  <Switch.Thumb className="pointer-events-none block h-4 w-4 rounded-full bg-background transition-[translate] duration-150 data-[state=checked]:translate-x-4.5 data-[state=unchecked]:translate-x-0.5 motion-reduce:transition-none" />
                </Switch.Root>
              </label>
            )}
          />
        ))}
      </CardContent>
    </Card>
  );
}
