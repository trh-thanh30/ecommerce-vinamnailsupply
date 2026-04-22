'use client';

import { useCreateShippingFee, useUpdateShippingFee } from '../hooks/use-shipping-fees';
import {
  shippingFeeSchema,
  type ShippingFeeFormValues,
  COUNTRIES,
} from '@/app/schema/shipping-fee.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast, useClickOutside } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { useUkAreas } from '../../common/hooks/use-uk-areas';
import { useState, useRef } from 'react';
import { ScrollArea } from '@repo/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

interface ShippingFeeFormProps {
  feeId?: string;
  initialData?: Partial<ShippingFeeFormValues>;
  mode?: 'create' | 'edit';
}

export function ShippingFeeForm({ feeId, initialData, mode = 'create' }: ShippingFeeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const createFee = useCreateShippingFee();
  const updateFee = useUpdateShippingFee();

  const isSubmitting = createFee.isPending || updateFee.isPending;

  const [areaQuery, setAreaQuery] = useState(initialData?.area || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { data: suggestions, isLoading: suggestionsLoading } = useUkAreas(areaQuery);
  const suggestionRef = useRef<HTMLDivElement>(null);

  const form = useForm<ShippingFeeFormValues>({
    resolver: zodResolver(shippingFeeSchema),
    defaultValues: {
      country: initialData?.country || '',
      area: initialData?.area || '',
      min_distance: initialData?.min_distance ?? null,
      max_distance: initialData?.max_distance ?? null,
      base_fee: initialData?.base_fee || 0,
      per_km_fee: initialData?.per_km_fee ?? null,
      free_above: initialData?.free_above ?? null,
      cod_enabled: initialData?.cod_enabled ?? false,
      cod_min_order_value: initialData?.cod_min_order_value ?? null,
      cod_max_order_value: initialData?.cod_max_order_value ?? null,
    },
  });

  const watchCountry = form.watch('country');
  const codEnabled = form.watch('cod_enabled');

  useClickOutside(suggestionRef, () => setShowSuggestions(false));

  const onSubmit = (data: ShippingFeeFormValues) => {
    const payload = data;
    if (mode === 'edit' && feeId) {
      updateFee.mutate(
        { id: feeId, payload },
        {
          onSuccess: () => {
            toast.success('Shipping fee updated successfully');
            router.push('/shipping-fees');
          },
          onError: (error) => {
            toast.error(error instanceof Error ? error.message : 'Failed to update shipping fee');
          },
        },
      );
    } else {
      createFee.mutate(payload, {
        onSuccess: () => {
          toast.success('Shipping fee created successfully');
          router.push('/shipping-fees');
        },
        onError: (error) => {
          toast.error(error instanceof Error ? error.message : 'Failed to create shipping fee');
        },
      });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 max-w-4xl mx-auto pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/shipping-fees">
            <Button variant="outline" size="icon" className="h-8 w-8" type="button">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <h2 className="text-2xl font-semibold tracking-tight">
            {mode === 'create' ? 'Add Shipping Fee' : 'Edit Shipping Fee'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="flex-1 cursor-pointer sm:flex-none"
            type="button"
            onClick={() => router.push('/shipping-fees')}
          >
            Discard
          </Button>
          <Button
            className="flex-1 cursor-pointer sm:flex-none"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Save Configuration' : 'Update Configuration'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Location Details</CardTitle>
            <CardDescription>
              Define where this shipping fee applies (Locked to UK).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country">Country *</Label>
                <Controller
                  name="country"
                  control={form.control}
                  render={({ field }) => (
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger id="country">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {COUNTRIES.map((country) => (
                          <SelectItem key={country.value} value={country.value}>
                            {country.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {form.formState.errors.country && (
                  <p className="text-xs text-red-500">{form.formState.errors.country.message}</p>
                )}
              </div>
              <div className="space-y-2 relative" ref={suggestionRef}>
                <Label htmlFor="area">Area / Postcode (Optional)</Label>
                <div className="relative">
                  <Input
                    id="area"
                    placeholder="e.g. London, SW1A..."
                    autoComplete="off"
                    {...form.register('area', {
                      onChange: (e) => {
                        setAreaQuery(e.target.value);
                        setShowSuggestions(true);
                      },
                    })}
                    onFocus={() => setShowSuggestions(true)}
                  />
                  {suggestionsLoading && (
                    <div className="absolute right-3 top-2.5">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground outline-none" />
                    </div>
                  )}
                </div>

                {showSuggestions && suggestions && suggestions.length > 0 && (
                  <Card className="absolute z-50 w-full mt-1 shadow-lg border overflow-hidden">
                    <ScrollArea className="h-50">
                      <div className="p-1">
                        {suggestions.map((s, i) => (
                          <div
                            key={`${s.postcode}-${i}`}
                            className="p-2 hover:bg-muted cursor-pointer rounded-sm text-sm"
                            onClick={() => {
                              form.setValue('area', `${s.admin_district} (${s.postcode})`);
                              setShowSuggestions(false);
                            }}
                          >
                            <div className="font-bold">{s.postcode}</div>
                            <div className="text-xs text-muted-foreground">
                              {s.admin_district}, {s.region}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </Card>
                )}
                {watchCountry === 'UK' && (
                  <p className="text-[10px] text-muted-foreground mr-1">
                    Suggestions from Postcodes.io proxy.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fee Configuration</CardTitle>
            <CardDescription>Set rates based on distance or order value.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_fee">Base Fee ($) *</Label>
                <Input id="base_fee" type="number" {...form.register('base_fee')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Flat rate applied to this region.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="per_km_fee">Per Km Fee ($)</Label>
                <Input id="per_km_fee" type="number" step="0.1" {...form.register('per_km_fee')} />
                <p className="text-[10px] text-muted-foreground mr-1">
                  Extra cost per kilometer (optional).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_distance">Min Distance (km)</Label>
                <Input
                  id="min_distance"
                  type="number"
                  step="0.1"
                  {...form.register('min_distance')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_distance">Max Distance (km)</Label>
                <Input
                  id="max_distance"
                  type="number"
                  step="0.1"
                  {...form.register('max_distance')}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="free_above">Free Shipping Above Order Total ($)</Label>
              <Input id="free_above" type="number" {...form.register('free_above')} />
              <p className="text-[10px] text-muted-foreground mr-1">
                Customers get free shipping if their order total exceeds this amount.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cash on Delivery</CardTitle>
            <CardDescription>
              Limit COD availability for this same area or distance rule.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Controller
              name="cod_enabled"
              control={form.control}
              render={({ field }) => (
                <label className="flex items-start gap-3 cursor-pointer rounded border p-4">
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    aria-label="Enable Cash on Delivery"
                    className="mt-0.5"
                  />
                  <span className="space-y-1">
                    <span className="block text-sm font-semibold">Enable COD for this rule</span>
                    <span className="block text-xs text-muted-foreground">
                      Customers can choose COD only when their address matches this rule and their
                      order total is within the limits below.
                    </span>
                  </span>
                </label>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cod_min_order_value">COD Minimum Order Total ($)</Label>
                <Input
                  id="cod_min_order_value"
                  type="number"
                  disabled={!codEnabled}
                  {...form.register('cod_min_order_value')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cod_max_order_value">COD Maximum Order Total ($)</Label>
                <Input
                  id="cod_max_order_value"
                  type="number"
                  disabled={!codEnabled}
                  {...form.register('cod_max_order_value')}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
