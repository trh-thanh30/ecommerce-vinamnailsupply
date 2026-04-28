'use client';

import {
  PARCEL_TYPES,
  shippingCarrierSchema,
  shippingRateSchema,
  shippingServiceSchema,
  shippingZoneSchema,
  type ShippingCarrierFormInput,
  type ShippingCarrierFormValues,
  type ShippingRateFormInput,
  type ShippingRateFormValues,
  type ShippingServiceFormInput,
  type ShippingServiceFormValues,
  type ShippingZoneFormInput,
  type ShippingZoneFormValues,
} from '@/app/schema/shipping-fee.schema';
import { useUkAreas } from '@/app/features/common/hooks/use-uk-areas';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useToast,
  type ShippingCarrier,
  type ShippingRate,
  type ShippingService,
  type ShippingZone,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { ScrollArea } from '@repo/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Edit, Info, Loader2, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  useCreateShippingCarrier,
  useCreateShippingRate,
  useCreateShippingService,
  useCreateShippingZone,
  useDeleteShippingCarrier,
  useDeleteShippingRate,
  useDeleteShippingService,
  useDeleteShippingZone,
  useShippingCarriers,
  useShippingRates,
  useShippingServices,
  useShippingZones,
  useUpdateShippingCarrier,
  useUpdateShippingRate,
  useUpdateShippingService,
  useUpdateShippingZone,
} from '../hooks/use-shipping-fees';

const checkboxClass =
  'h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50';

function money(value: number | string) {
  return `£${Number(value).toFixed(2)}`;
}

function weight(value: number | string) {
  return Number(value).toFixed(2);
}

function getPostcodeArea(postcode: string) {
  return (
    postcode
      .replace(/\s+/g, '')
      .toUpperCase()
      .match(/^[A-Z]+/)?.[0] ?? postcode.toUpperCase()
  );
}

function toCode(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function ShippingFeeTable() {
  const { data: zones = [], isLoading: isLoadingZones } = useShippingZones();
  const { data: carriers = [], isLoading: isLoadingCarriers } = useShippingCarriers();
  const { data: services = [], isLoading: isLoadingServices } = useShippingServices();
  const { data: rates = [], isLoading: isLoadingRates } = useShippingRates();

  return (
    <div className="grid gap-6">
      <ShippingGuideDialog />
      <ZoneSection zones={zones} isLoading={isLoadingZones} />
      <CarrierSection carriers={carriers} isLoading={isLoadingCarriers} />
      <ServiceSection
        services={services}
        carriers={carriers}
        isLoading={isLoadingServices || isLoadingCarriers}
      />
      <RateSection
        rates={rates}
        zones={zones}
        services={services}
        isLoading={isLoadingRates || isLoadingZones || isLoadingServices}
      />
    </div>
  );
}

function ShippingGuideDialog() {
  return (
    <div className="flex justify-end">
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="gap-2">
            <Info className="h-4 w-4" />
            Shipping setup guide
          </Button>
        </DialogTrigger>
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
                'Weight from/to are chargeable weight bands in kg. Volumetric weight may be used when dimensions exist.',
                'Price is the amount charged for that exact band.',
              ]}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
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

function ZoneSection({ zones, isLoading }: { zones: ShippingZone[]; isLoading: boolean }) {
  const toast = useToast();
  const [editing, setEditing] = useState<ShippingZone | null>(null);
  const [postcodeQuery, setPostcodeQuery] = useState('');
  const [showPostcodeSuggestions, setShowPostcodeSuggestions] = useState(false);
  const { data: postcodeSuggestions = [], isLoading: isLoadingPostcodes } =
    useUkAreas(postcodeQuery);
  const createZone = useCreateShippingZone();
  const updateZone = useUpdateShippingZone();
  const deleteZone = useDeleteShippingZone();
  const form = useForm<ShippingZoneFormInput, unknown, ShippingZoneFormValues>({
    resolver: zodResolver(shippingZoneSchema),
    defaultValues: { name: '', code: '', country: 'UK', postcode_pattern: '', is_active: true },
  });

  useEffect(() => {
    form.reset(
      editing
        ? {
            name: editing.name,
            code: editing.code,
            country: editing.country,
            postcode_pattern: editing.postcode_pattern,
            is_active: editing.is_active,
          }
        : { name: '', code: '', country: 'UK', postcode_pattern: '', is_active: true },
    );
  }, [editing, form]);

  const selectPostcodeSuggestion = (suggestion: {
    postcode: string;
    admin_district: string;
    region: string;
  }) => {
    const postcodeArea = getPostcodeArea(suggestion.postcode);
    form.setValue('postcode_pattern', postcodeArea, { shouldDirty: true, shouldValidate: true });

    if (!form.getValues('name')) {
      form.setValue('name', suggestion.admin_district || `${postcodeArea} Zone`, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (!form.getValues('code')) {
      form.setValue('code', `UK_${postcodeArea}`, { shouldDirty: true, shouldValidate: true });
    }

    setPostcodeQuery(suggestion.postcode);
    setShowPostcodeSuggestions(false);
  };

  const syncZoneFromPostcodePattern = (value: string) => {
    const postcodePattern = value.trim().toUpperCase();
    if (!postcodePattern) return;

    if (!form.getValues('code')) {
      form.setValue(
        'code',
        postcodePattern === '*' ? 'UK_FALLBACK' : `UK_${toCode(postcodePattern)}`,
        {
          shouldDirty: true,
          shouldValidate: true,
        },
      );
    }

    if (!form.getValues('name') && postcodePattern === '*') {
      form.setValue('name', 'UK Fallback', { shouldDirty: true, shouldValidate: true });
    }
  };

  const onSubmit = (values: ShippingZoneFormValues) => {
    const mutation = editing ? updateZone : createZone;
    const payload = editing ? { id: editing.id, payload: values } : values;
    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(editing ? 'Zone updated' : 'Zone created');
        setEditing(null);
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Postcode Zones</CardTitle>
        <CardDescription>Map UK postcode prefixes to shipping zones.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 md:grid-cols-5">
          <Field label="Postcode prefix" hint="Search postcode/area or type * as fallback.">
            <div className="relative">
              <Input
                placeholder="Search SW1A or type SW"
                {...form.register('postcode_pattern', {
                  onChange: (event) => {
                    syncZoneFromPostcodePattern(event.target.value);
                    setPostcodeQuery(event.target.value);
                    setShowPostcodeSuggestions(true);
                  },
                })}
                onFocus={() => setShowPostcodeSuggestions(true)}
                onBlur={() => setTimeout(() => setShowPostcodeSuggestions(false), 120)}
              />
              {isLoadingPostcodes && (
                <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
              )}
              {showPostcodeSuggestions && postcodeSuggestions.length > 0 && (
                <Card className="absolute z-50 mt-1 w-full overflow-hidden border shadow-lg">
                  <ScrollArea className="h-48">
                    <div className="p-1">
                      {postcodeSuggestions.map((suggestion, index) => {
                        const postcodeArea = getPostcodeArea(suggestion.postcode);
                        return (
                          <button
                            key={`${suggestion.postcode}-${index}`}
                            type="button"
                            className="w-full rounded-sm p-2 text-left text-sm hover:bg-muted"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => selectPostcodeSuggestion(suggestion)}
                          >
                            <div className="font-semibold">
                              {postcodeArea} from {suggestion.postcode}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {suggestion.admin_district}, {suggestion.region}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </Card>
              )}
            </div>
          </Field>
          <Field label="Zone name" hint="Readable name shown to admins.">
            <Input
              placeholder="Mainland UK"
              {...form.register('name', {
                onChange: (event) => {
                  if (!form.getValues('code')) {
                    form.setValue('code', toCode(event.target.value), {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
          </Field>
          <Field label="Zone code" hint="Unique internal code.">
            <Input placeholder="UK_MAINLAND" {...form.register('code')} />
          </Field>
          <Field label="Country" hint="Country code used by postcode matching.">
            <Input placeholder="UK" {...form.register('country')} />
          </Field>
          <div className="flex items-end gap-3">
            <label className="mb-2 flex items-center gap-2 text-sm">
              <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
              Active
            </label>
            <Button type="submit" disabled={createZone.isPending || updateZone.isPending}>
              {(createZone.isPending || updateZone.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {editing ? 'Update' : 'Add'}
            </Button>
            {editing && (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
        <ShippingRows isLoading={isLoading} emptyText="No zones">
          {zones.map((zone) => (
            <div key={zone.id} className="grid gap-3 border-t py-3 md:grid-cols-5 md:items-center">
              <div className="font-medium">{zone.name}</div>
              <div className="text-sm text-muted-foreground">{zone.code}</div>
              <div className="text-sm">{zone.country}</div>
              <div className="text-sm">{zone.postcode_pattern}</div>
              <RowActions
                isActive={zone.is_active}
                onEdit={() => setEditing(zone)}
                onDelete={() => deleteZone.mutate(zone.id)}
              />
            </div>
          ))}
        </ShippingRows>
      </CardContent>
    </Card>
  );
}

function CarrierSection({
  carriers,
  isLoading,
}: {
  carriers: ShippingCarrier[];
  isLoading: boolean;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState<ShippingCarrier | null>(null);
  const createCarrier = useCreateShippingCarrier();
  const updateCarrier = useUpdateShippingCarrier();
  const deleteCarrier = useDeleteShippingCarrier();
  const form = useForm<ShippingCarrierFormInput, unknown, ShippingCarrierFormValues>({
    resolver: zodResolver(shippingCarrierSchema),
    defaultValues: { name: '', code: '', is_active: true },
  });

  useEffect(() => {
    form.reset(
      editing
        ? { name: editing.name, code: editing.code, is_active: editing.is_active }
        : { name: '', code: '', is_active: true },
    );
  }, [editing, form]);

  const onSubmit = (values: ShippingCarrierFormValues) => {
    const mutation = editing ? updateCarrier : createCarrier;
    const payload = editing ? { id: editing.id, payload: values } : values;
    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(editing ? 'Carrier updated' : 'Carrier created');
        setEditing(null);
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Carriers</CardTitle>
        <CardDescription>Royal Mail, DPD, or other carriers.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 md:grid-cols-4">
          <Field label="Carrier name" hint="Delivery company name.">
            <Input
              placeholder="Royal Mail"
              {...form.register('name', {
                onChange: (event) => {
                  if (!form.getValues('code')) {
                    form.setValue('code', toCode(event.target.value), {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
          </Field>
          <Field label="Carrier code" hint="Unique internal carrier code.">
            <Input placeholder="ROYAL_MAIL" {...form.register('code')} />
          </Field>
          <label className="flex items-end gap-2 pb-2 text-sm">
            <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
            Active
          </label>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={createCarrier.isPending || updateCarrier.isPending}>
              {editing ? 'Update' : 'Add'}
            </Button>
            {editing && (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
        <ShippingRows isLoading={isLoading} emptyText="No carriers">
          {carriers.map((carrier) => (
            <div
              key={carrier.id}
              className="grid gap-3 border-t py-3 md:grid-cols-4 md:items-center"
            >
              <div className="font-medium">{carrier.name}</div>
              <div className="text-sm text-muted-foreground">{carrier.code}</div>
              <div className="text-sm">{carrier.services?.length ?? 0} service(s)</div>
              <RowActions
                isActive={carrier.is_active}
                onEdit={() => setEditing(carrier)}
                onDelete={() => deleteCarrier.mutate(carrier.id)}
              />
            </div>
          ))}
        </ShippingRows>
      </CardContent>
    </Card>
  );
}

function ServiceSection({
  services,
  carriers,
  isLoading,
}: {
  services: ShippingService[];
  carriers: ShippingCarrier[];
  isLoading: boolean;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState<ShippingService | null>(null);
  const createService = useCreateShippingService();
  const updateService = useUpdateShippingService();
  const deleteService = useDeleteShippingService();
  const form = useForm<ShippingServiceFormInput, unknown, ShippingServiceFormValues>({
    resolver: zodResolver(shippingServiceSchema),
    defaultValues: {
      carrier_id: '',
      name: '',
      code: '',
      description: '',
      supports_liquid: true,
      supports_flammable: false,
      is_active: true,
    },
  });
  const buildServiceCode = (serviceName: string, carrierId = form.getValues('carrier_id')) => {
    const carrier = carriers.find((item) => item.id === carrierId);
    const carrierCode = carrier?.code ? `${toCode(carrier.code)}_` : '';
    return `${carrierCode}${toCode(serviceName)}`;
  };

  useEffect(() => {
    form.reset(
      editing
        ? {
            carrier_id: editing.carrier_id,
            name: editing.name,
            code: editing.code,
            description: editing.description ?? '',
            supports_liquid: editing.supports_liquid,
            supports_flammable: editing.supports_flammable,
            is_active: editing.is_active,
          }
        : {
            carrier_id: '',
            name: '',
            code: '',
            description: '',
            supports_liquid: true,
            supports_flammable: false,
            is_active: true,
          },
    );
  }, [editing, form]);

  const onSubmit = (values: ShippingServiceFormValues) => {
    const payload = { ...values, description: values.description?.trim() || null };
    const mutation = editing ? updateService : createService;
    const mutationPayload = editing ? { id: editing.id, payload } : payload;
    mutation.mutate(mutationPayload as never, {
      onSuccess: () => {
        toast.success(editing ? 'Service updated' : 'Service created');
        setEditing(null);
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Services</CardTitle>
        <CardDescription>Carrier services and restricted-goods support.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 md:grid-cols-6">
          <Field label="Carrier" hint="Company providing this service.">
            <Controller
              name="carrier_id"
              control={form.control}
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value);
                    if (!form.getValues('code') && form.getValues('name')) {
                      form.setValue('code', buildServiceCode(form.getValues('name'), value), {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select carrier" />
                  </SelectTrigger>
                  <SelectContent>
                    {carriers.map((carrier) => (
                      <SelectItem key={carrier.id} value={carrier.id}>
                        {carrier.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Service name" hint="Customer/admin readable service name.">
            <Input
              placeholder="Tracked 48"
              {...form.register('name', {
                onChange: (event) => {
                  if (!form.getValues('code')) {
                    form.setValue('code', buildServiceCode(event.target.value), {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
          </Field>
          <Field label="Service code" hint="Unique internal service code.">
            <Input placeholder="RM_TRACKED_48" {...form.register('code')} />
          </Field>
          <Field label="Description" hint="Optional short note.">
            <Input placeholder="2-3 business days" {...form.register('description')} />
          </Field>
          <div className="grid gap-1 pt-6 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={checkboxClass}
                {...form.register('supports_liquid')}
              />
              Liquid
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className={checkboxClass}
                {...form.register('supports_flammable')}
              />
              Flammable
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
              Active
            </label>
          </div>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={createService.isPending || updateService.isPending}>
              {editing ? 'Update' : 'Add'}
            </Button>
            {editing && (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
        <ShippingRows isLoading={isLoading} emptyText="No services">
          {services.map((service) => (
            <div
              key={service.id}
              className="grid gap-3 border-t py-3 md:grid-cols-6 md:items-center"
            >
              <div className="font-medium">{service.name}</div>
              <div className="text-sm text-muted-foreground">{service.carrier?.name}</div>
              <div className="text-sm">{service.code}</div>
              <div className="text-sm">{service.supports_liquid ? 'Liquid OK' : 'No liquid'}</div>
              <div className="text-sm">
                {service.supports_flammable ? 'Flammable OK' : 'No flammable'}
              </div>
              <RowActions
                isActive={service.is_active}
                onEdit={() => setEditing(service)}
                onDelete={() => deleteService.mutate(service.id)}
              />
            </div>
          ))}
        </ShippingRows>
      </CardContent>
    </Card>
  );
}

function RateSection({
  rates,
  zones,
  services,
  isLoading,
}: {
  rates: ShippingRate[];
  zones: ShippingZone[];
  services: ShippingService[];
  isLoading: boolean;
}) {
  const toast = useToast();
  const [editing, setEditing] = useState<ShippingRate | null>(null);
  const createRate = useCreateShippingRate();
  const updateRate = useUpdateShippingRate();
  const deleteRate = useDeleteShippingRate();
  const form = useForm<ShippingRateFormInput, unknown, ShippingRateFormValues>({
    resolver: zodResolver(shippingRateSchema),
    defaultValues: {
      zone_id: '',
      service_id: '',
      parcel_type: 'SMALL_PARCEL',
      weight_from: 0,
      weight_to: 0,
      price: 0,
      is_active: true,
    },
  });

  useEffect(() => {
    form.reset(
      editing
        ? {
            zone_id: editing.zone_id,
            service_id: editing.service_id,
            parcel_type: editing.parcel_type,
            weight_from: Number(editing.weight_from),
            weight_to: Number(editing.weight_to),
            price: Number(editing.price),
            is_active: editing.is_active,
          }
        : {
            zone_id: '',
            service_id: '',
            parcel_type: 'SMALL_PARCEL',
            weight_from: 0,
            weight_to: 0,
            price: 0,
            is_active: true,
          },
    );
  }, [editing, form]);

  const onSubmit = (values: ShippingRateFormValues) => {
    const mutation = editing ? updateRate : createRate;
    const payload = editing ? { id: editing.id, payload: values } : values;
    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(editing ? 'Rate updated' : 'Rate created');
        setEditing(null);
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rates</CardTitle>
        <CardDescription>Zone + service + parcel type + weight band pricing.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-3 md:grid-cols-7">
          <Field label="Zone" hint="Postcode zone this price applies to.">
            <Controller
              name="zone_id"
              control={form.control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select zone" />
                  </SelectTrigger>
                  <SelectContent>
                    {zones.map((zone) => (
                      <SelectItem key={zone.id} value={zone.id}>
                        {zone.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Service" hint="Carrier service this price applies to.">
            <Controller
              name="service_id"
              control={form.control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.carrier?.code} {service.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Parcel type" hint="Must match product parcel type.">
            <Controller
              name="parcel_type"
              control={form.control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select parcel" />
                  </SelectTrigger>
                  <SelectContent>
                    {PARCEL_TYPES.map((parcelType) => (
                      <SelectItem key={parcelType.value} value={parcelType.value}>
                        {parcelType.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field label="Weight from" hint="Lower bound in kg.">
            <Input
              type="number"
              min={0}
              step="0.01"
              placeholder="0.00"
              {...form.register('weight_from')}
            />
          </Field>
          <Field label="Weight to" hint="Upper bound in kg.">
            <Input
              type="number"
              min={0}
              step="0.01"
              placeholder="1.00"
              {...form.register('weight_to')}
            />
          </Field>
          <Field label="Price" hint="Shipping price for this band.">
            <Input
              type="number"
              min={0}
              step="0.01"
              placeholder="3.99"
              {...form.register('price')}
            />
          </Field>
          <div className="flex items-end gap-3">
            <label className="mb-2 flex items-center gap-2 text-sm">
              <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
              Active
            </label>
            <Button type="submit" disabled={createRate.isPending || updateRate.isPending}>
              {editing ? 'Update' : 'Add'}
            </Button>
            {editing && (
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
        <ShippingRows isLoading={isLoading} emptyText="No rates">
          {rates.map((rate) => (
            <div key={rate.id} className="grid gap-3 border-t py-3 md:grid-cols-7 md:items-center">
              <div className="font-medium">{rate.zone?.name}</div>
              <div className="text-sm">{rate.service?.carrier?.name}</div>
              <div className="text-sm">{rate.service?.name}</div>
              <div className="text-sm">{rate.parcel_type}</div>
              <div className="text-sm">
                {weight(rate.weight_from)}-{weight(rate.weight_to)} kg
              </div>
              <div className="font-medium">{money(rate.price)}</div>
              <RowActions
                isActive={rate.is_active}
                onEdit={() => setEditing(rate)}
                onDelete={() => deleteRate.mutate(rate.id)}
              />
            </div>
          ))}
        </ShippingRows>
      </CardContent>
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
      <p className="text-[10px] leading-4 text-muted-foreground">{hint}</p>
    </div>
  );
}

function ShippingRows({
  isLoading,
  emptyText,
  children,
}: {
  isLoading: boolean;
  emptyText: string;
  children: ReactNode;
}) {
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading...</p>;
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return <div>{children}</div>;
}

function RowActions({
  isActive,
  onEdit,
  onDelete,
}: {
  isActive: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <span className={isActive ? 'text-xs text-emerald-600' : 'text-xs text-muted-foreground'}>
        {isActive ? 'Active' : 'Inactive'}
      </span>
      <Button type="button" variant="ghost" size="icon" onClick={onEdit}>
        <Edit className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-destructive"
        onClick={onDelete}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
