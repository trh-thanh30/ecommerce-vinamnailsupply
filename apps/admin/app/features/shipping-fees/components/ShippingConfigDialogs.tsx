'use client';

import { useUkAreas } from '@/app/features/common/hooks/use-uk-areas';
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
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useToast,
  type ShippingCarrier,
  type ShippingRate,
  type ShippingService,
  type ShippingZone,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { Loader2, RefreshCw } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  useCreateShippingCarrier,
  useCreateShippingRate,
  useCreateShippingService,
  useCreateShippingZone,
  useUpdateShippingRate,
} from '../hooks/use-shipping-fees';

const checkboxClass =
  'h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50';

type CreateShippingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  zones: ShippingZone[];
  carriers: ShippingCarrier[];
  services: ShippingService[];
};

type RateEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rate: ShippingRate | null;
  zones: ShippingZone[];
  services: ShippingService[];
};

function toCode(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getPostcodeArea(postcode: string) {
  return (
    postcode
      .replace(/\s+/g, '')
      .toUpperCase()
      .match(/^[A-Z]+/)?.[0] ?? postcode.toUpperCase()
  );
}

export function CreateShippingDialog({
  open,
  onOpenChange,
  zones,
  carriers,
  services,
}: CreateShippingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>Create shipping configuration</DialogTitle>
          <DialogDescription>
            Create zones, carriers, services, or weight-band rates.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="rate" className="mt-2">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="rate">Rate</TabsTrigger>
            <TabsTrigger value="zone">Zone</TabsTrigger>
            <TabsTrigger value="carrier">Carrier</TabsTrigger>
            <TabsTrigger value="service">Service</TabsTrigger>
          </TabsList>
          <TabsContent value="rate" className="mt-5">
            <RateForm
              zones={zones}
              services={services}
              onSaved={() => onOpenChange(false)}
              onCancel={() => onOpenChange(false)}
            />
          </TabsContent>
          <TabsContent value="zone" className="mt-5">
            <ZoneForm onCancel={() => onOpenChange(false)} />
            <SectionListDivider />
            <ZoneList zones={zones} />
          </TabsContent>
          <TabsContent value="carrier" className="mt-5">
            <CarrierForm onCancel={() => onOpenChange(false)} />
            <SectionListDivider />
            <CarrierList carriers={carriers} />
          </TabsContent>
          <TabsContent value="service" className="mt-5">
            <ServiceForm carriers={carriers} onCancel={() => onOpenChange(false)} />
            <SectionListDivider />
            <ServiceList services={services} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

export function RateEditDialog({ open, onOpenChange, rate, zones, services }: RateEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit shipping rate</DialogTitle>
          <DialogDescription>
            Update the zone, service, parcel type, weight band, or price.
          </DialogDescription>
        </DialogHeader>
        {rate && (
          <RateForm
            rate={rate}
            zones={zones}
            services={services}
            onSaved={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ZoneForm({ onCancel }: { onCancel: () => void }) {
  const toast = useToast();
  const createZone = useCreateShippingZone();
  const [postcodeQuery, setPostcodeQuery] = useState('');
  const [showPostcodeSuggestions, setShowPostcodeSuggestions] = useState(false);
  const { data: postcodeSuggestions = [], isLoading: isLoadingPostcodes } =
    useUkAreas(postcodeQuery);
  const form = useForm<ShippingZoneFormInput, unknown, ShippingZoneFormValues>({
    resolver: zodResolver(shippingZoneSchema),
    defaultValues: { name: '', code: '', country: 'UK', postcode_pattern: '', is_active: true },
  });

  const resetZoneForm = () => {
    form.reset({ name: '', code: '', country: 'UK', postcode_pattern: '', is_active: true });
    setPostcodeQuery('');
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

  const selectPostcodeSuggestion = (suggestion: {
    postcode: string;
    admin_district: string;
    region: string;
  }) => {
    const postcodeArea = getPostcodeArea(suggestion.postcode);

    form.setValue('postcode_pattern', postcodeArea, { shouldDirty: true, shouldValidate: true });
    form.setValue('country', 'UK', { shouldDirty: true, shouldValidate: true });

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
  const onSubmit = (values: ShippingZoneFormValues) => {
    createZone.mutate(values, {
      onSuccess: () => {
        toast.success('Zone created');
        resetZoneForm();
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Postcode prefix">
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
              <div className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-md border bg-background p-1 shadow-lg">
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
            )}
          </div>
        </Field>
        <Field label="Zone name">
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
        <Field label="Zone code">
          <Input placeholder="UK_MAINLAND" {...form.register('code')} />
        </Field>
        <Field label="Country">
          <Input placeholder="UK" {...form.register('country')} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
        Active
      </label>
      <FormFooter
        onCancel={onCancel}
        onRefresh={resetZoneForm}
        isPending={createZone.isPending}
        submitLabel="Create zone"
      />
    </form>
  );
}

function CarrierForm({ onCancel }: { onCancel: () => void }) {
  const toast = useToast();
  const createCarrier = useCreateShippingCarrier();
  const defaultValues = { name: '', code: '', is_active: true };
  const form = useForm<ShippingCarrierFormInput, unknown, ShippingCarrierFormValues>({
    resolver: zodResolver(shippingCarrierSchema),
    defaultValues,
  });

  const onSubmit = (values: ShippingCarrierFormValues) => {
    createCarrier.mutate(values, {
      onSuccess: () => {
        toast.success('Carrier created');
        form.reset(defaultValues);
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Carrier name">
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
        <Field label="Carrier code">
          <Input placeholder="ROYAL_MAIL" {...form.register('code')} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
        Active
      </label>
      <FormFooter
        onCancel={onCancel}
        onRefresh={() => form.reset(defaultValues)}
        isPending={createCarrier.isPending}
        submitLabel="Create carrier"
      />
    </form>
  );
}

function ServiceForm({
  carriers,
  onCancel,
}: {
  carriers: ShippingCarrier[];
  onCancel: () => void;
}) {
  const toast = useToast();
  const createService = useCreateShippingService();
  const defaultValues = {
    carrier_id: '',
    name: '',
    code: '',
    description: '',
    supports_liquid: true,
    supports_flammable: false,
    is_active: true,
  };
  const form = useForm<ShippingServiceFormInput, unknown, ShippingServiceFormValues>({
    resolver: zodResolver(shippingServiceSchema),
    defaultValues,
  });

  const buildServiceCode = (serviceName: string, carrierId = form.getValues('carrier_id')) => {
    const carrier = carriers.find((item) => item.id === carrierId);
    const carrierCode = carrier?.code ? `${toCode(carrier.code)}_` : '';
    return `${carrierCode}${toCode(serviceName)}`;
  };

  const onSubmit = (values: ShippingServiceFormValues) => {
    createService.mutate(
      { ...values, description: values.description?.trim() || null },
      {
        onSuccess: () => {
          toast.success('Service created');
          form.reset(defaultValues);
        },
        onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
      },
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Carrier">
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
        <Field label="Service name">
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
        <Field label="Service code">
          <Input placeholder="RM_TRACKED_48" {...form.register('code')} />
        </Field>
        <Field label="Description">
          <Input placeholder="2-3 business days" {...form.register('description')} />
        </Field>
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-3">
        <label className="flex items-center gap-2">
          <input type="checkbox" className={checkboxClass} {...form.register('supports_liquid')} />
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
      <FormFooter
        onCancel={onCancel}
        onRefresh={() => form.reset(defaultValues)}
        isPending={createService.isPending}
        submitLabel="Create service"
      />
    </form>
  );
}

function RateForm({
  rate,
  zones,
  services,
  onSaved,
  onCancel,
}: {
  rate?: ShippingRate;
  zones: ShippingZone[];
  services: ShippingService[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const toast = useToast();
  const createRate = useCreateShippingRate();
  const updateRate = useUpdateShippingRate();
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

  const getDefaultValues = (): ShippingRateFormInput => {
    return rate
      ? {
          zone_id: rate.zone_id,
          service_id: rate.service_id,
          parcel_type: rate.parcel_type,
          weight_from: Number(rate.weight_from),
          weight_to: Number(rate.weight_to),
          price: Number(rate.price),
          is_active: rate.is_active,
        }
      : {
          zone_id: '',
          service_id: '',
          parcel_type: 'SMALL_PARCEL',
          weight_from: 0,
          weight_to: 0,
          price: 0,
          is_active: true,
        };
  };

  useEffect(() => {
    form.reset(getDefaultValues());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, rate]);

  const onSubmit = (values: ShippingRateFormValues) => {
    const mutation = rate ? updateRate : createRate;
    const payload = rate ? { id: rate.id, payload: values } : values;

    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(rate ? 'Rate updated' : 'Rate created');
        onSaved();
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  const isPending = createRate.isPending || updateRate.isPending;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Zone">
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
        <Field label="Service">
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
        <Field label="Parcel type">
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
        <Field label="Price">
          <Input type="number" min={0} step="0.01" placeholder="3.99" {...form.register('price')} />
        </Field>
        <Field label="Weight from">
          <Input
            type="number"
            min={0}
            step="0.01"
            placeholder="0.00"
            {...form.register('weight_from')}
          />
        </Field>
        <Field label="Weight to">
          <Input
            type="number"
            min={0}
            step="0.01"
            placeholder="1.00"
            {...form.register('weight_to')}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
        Active
      </label>
      <FormFooter
        onCancel={onCancel}
        onRefresh={() => form.reset(getDefaultValues())}
        isPending={isPending}
        submitLabel={rate ? 'Update rate' : 'Create rate'}
      />
    </form>
  );
}

function SectionListDivider() {
  return <hr className="my-5 border-border" />;
}

function ZoneList({ zones }: { zones: ShippingZone[] }) {
  return (
    <ConfigList
      emptyText="No zones created"
      headers={['Zone name', 'Code / Country', 'Postcode', 'Status']}
    >
      {zones.map((zone) => (
        <ConfigRow
          key={zone.id}
          title={zone.name}
          description={`${zone.code} / ${zone.country}`}
          meta={zone.postcode_pattern}
          isActive={zone.is_active}
        />
      ))}
    </ConfigList>
  );
}

function CarrierList({ carriers }: { carriers: ShippingCarrier[] }) {
  return (
    <ConfigList
      emptyText="No carriers created"
      headers={['Carrier name', 'Code', 'Services', 'Status']}
    >
      {carriers.map((carrier) => (
        <ConfigRow
          key={carrier.id}
          title={carrier.name}
          description={carrier.code}
          meta={`${carrier.services?.length ?? 0} service(s)`}
          isActive={carrier.is_active}
        />
      ))}
    </ConfigList>
  );
}

function ServiceList({ services }: { services: ShippingService[] }) {
  return (
    <ConfigList
      emptyText="No services created"
      headers={['Service name', 'Carrier / Code', 'Support', 'Status']}
    >
      {services.map((service) => (
        <ConfigRow
          key={service.id}
          title={service.name}
          description={`${service.carrier?.name ?? 'No carrier'} / ${service.code}`}
          meta={[
            service.supports_liquid ? 'Liquid' : 'No liquid',
            service.supports_flammable ? 'Flammable' : 'No flammable',
          ].join(' / ')}
          isActive={service.is_active}
        />
      ))}
    </ConfigList>
  );
}

function ConfigList({
  children,
  emptyText,
  headers,
}: {
  children: ReactNode;
  emptyText: string;
  headers: [string, string, string, string];
}) {
  if (!children || (Array.isArray(children) && children.length === 0)) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div className="max-h-64 overflow-y-auto rounded-md border">
      <div className="sticky top-0 z-10 grid gap-2 border-b bg-background px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
        {headers.map((header) => (
          <div key={header}>{header}</div>
        ))}
      </div>
      {children}
    </div>
  );
}

function ConfigRow({
  title,
  description,
  meta,
  isActive,
}: {
  title: string;
  description: string;
  meta: string;
  isActive: boolean;
}) {
  return (
    <div className="grid gap-2 border-b px-3 py-3 last:border-b-0 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
      <div className="font-medium">{title}</div>
      <div className="text-sm text-muted-foreground">{description}</div>
      <div className="text-sm">{meta}</div>
      <div className={isActive ? 'text-xs text-emerald-600' : 'text-xs text-muted-foreground'}>
        {isActive ? 'Active' : 'Inactive'}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function FormFooter({
  onCancel,
  onRefresh,
  isPending,
  submitLabel,
}: {
  onCancel: () => void;
  onRefresh: () => void;
  isPending: boolean;
  submitLabel: string;
}) {
  return (
    <DialogFooter className="gap-2 pt-2">
      <Button type="button" variant="outline" onClick={onRefresh} disabled={isPending}>
        <RefreshCw className="h-4 w-4" />
        Refresh
      </Button>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={isPending}>
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </DialogFooter>
  );
}
