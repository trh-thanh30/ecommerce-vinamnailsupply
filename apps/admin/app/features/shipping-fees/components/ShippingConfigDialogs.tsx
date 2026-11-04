'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { DiscardButton, useDiscardConfirmation } from '@/app/components/ui/discard-button';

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
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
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
import { Edit, Loader2, Power, PowerOff, Trash2, RotateCcw, Save } from 'lucide-react';
import {
  Children,
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Portal } from 'radix-ui';
import { Controller, useForm } from 'react-hook-form';
import {
  useCreateShippingCarrier,
  useCreateShippingRate,
  useCreateShippingService,
  useCreateShippingZone,
  useDeleteShippingCarrier,
  useDeleteShippingService,
  useDeleteShippingZone,
  useUpdateShippingCarrier,
  useUpdateShippingRate,
  useUpdateShippingService,
  useUpdateShippingZone,
} from '../hooks/use-shipping-fees';

export const ShippingPageActionsContext = createContext<{
  container: HTMLDivElement | null;
  backHandlerRef: RefObject<(() => void) | null>;
} | null>(null);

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

export type ShippingConfigTab = 'rate' | 'zone' | 'carrier' | 'service';

export type ShippingConfigActionContext = {
  tab: ShippingConfigTab;
  mode: 'create' | 'edit';
};

function toCode(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getRateDefaultValues(rate?: ShippingRate | null): ShippingRateFormInput {
  if (!rate) {
    return {
      zone_id: '',
      service_id: '',
      parcel_type: 'SMALL_PARCEL',
      weight_from: 0,
      weight_to: 0,
      price: 0,
      is_active: true,
    };
  }

  return {
    zone_id: rate.zone_id || rate.zone?.id || '',
    service_id: rate.service_id || rate.service?.id || '',
    parcel_type: rate.parcel_type || 'SMALL_PARCEL',
    weight_from: Number(rate.weight_from),
    weight_to: Number(rate.weight_to),
    price: Number(rate.price),
    is_active: rate.is_active,
  };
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-7xl">
        <DialogHeader>
          <DialogTitle>Create shipping configuration</DialogTitle>
          <DialogDescription>
            Create zones, carriers, services, or weight-band rates.
          </DialogDescription>
        </DialogHeader>
        <ShippingConfigTabs
          zones={zones}
          carriers={carriers}
          services={services}
          onRateSaved={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

export function ShippingConfigTabs({
  zones,
  carriers,
  services,
  onRateSaved,
  onCancel,
  discardOnCancel = false,
  formIdPrefix = 'shipping-config',
  onActionContextChange,
}: {
  zones: ShippingZone[];
  carriers: ShippingCarrier[];
  services: ShippingService[];
  onRateSaved: () => void;
  onCancel: () => void;
  discardOnCancel?: boolean;
  formIdPrefix?: string;
  onActionContextChange?: (context: ShippingConfigActionContext) => void;
}) {
  const [activeTab, setActiveTab] = useState<ShippingConfigTab>('rate');
  const [editingZone, setEditingZone] = useState<ShippingZone | null>(null);
  const [editingCarrier, setEditingCarrier] = useState<ShippingCarrier | null>(null);
  const [editingService, setEditingService] = useState<ShippingService | null>(null);

  const scrollEditTargetIntoView = useCallback((targetId: string, fallbackFormId: string) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(targetId) ?? document.getElementById(fallbackFormId);
        if (!target) return;

        target.scrollIntoView({ block: 'start', behavior: 'smooth' });

        const scrollParent = target.closest(
          '[data-radix-scroll-area-viewport], main, [role="dialog"]',
        );
        if (scrollParent instanceof HTMLElement) {
          const parentRect = scrollParent.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          scrollParent.scrollTo({
            top: scrollParent.scrollTop + targetRect.top - parentRect.top - 16,
            left: 0,
            behavior: 'smooth',
          });
        }
      });
    });
  }, []);

  const editZone = useCallback(
    (zone: ShippingZone) => {
      const formId = `${formIdPrefix}-zone-form`;
      setEditingZone(zone);
      scrollEditTargetIntoView(`${formIdPrefix}-zone-edit-notice`, formId);
    },
    [formIdPrefix, scrollEditTargetIntoView],
  );

  const editCarrier = useCallback(
    (carrier: ShippingCarrier) => {
      const formId = `${formIdPrefix}-carrier-form`;
      setEditingCarrier(carrier);
      scrollEditTargetIntoView(`${formIdPrefix}-carrier-edit-notice`, formId);
    },
    [formIdPrefix, scrollEditTargetIntoView],
  );

  const editService = useCallback(
    (service: ShippingService) => {
      const formId = `${formIdPrefix}-service-form`;
      setEditingService(service);
      scrollEditTargetIntoView(`${formIdPrefix}-service-edit-notice`, formId);
    },
    [formIdPrefix, scrollEditTargetIntoView],
  );

  useEffect(() => {
    const mode =
      (activeTab === 'zone' && editingZone) ||
      (activeTab === 'carrier' && editingCarrier) ||
      (activeTab === 'service' && editingService)
        ? 'edit'
        : 'create';

    onActionContextChange?.({ tab: activeTab, mode });
  }, [activeTab, editingCarrier, editingService, editingZone, onActionContextChange]);

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value as ShippingConfigTab)}
      className="mt-2 min-w-0"
    >
      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
        <TabsTrigger value="rate">Rate</TabsTrigger>
        <TabsTrigger value="zone">Zone</TabsTrigger>
        <TabsTrigger value="carrier">Carrier</TabsTrigger>
        <TabsTrigger value="service">Service</TabsTrigger>
      </TabsList>
      <TabsContent value="rate" className="mt-5">
        <RateForm
          discardOnCancel={discardOnCancel}
          formId={`${formIdPrefix}-rate-form`}
          zones={zones}
          services={services}
          onSaved={onRateSaved}
          onCancel={onCancel}
        />
      </TabsContent>
      <TabsContent value="zone" className="mt-5">
        {editingZone && (
          <EditModeNotice
            id={`${formIdPrefix}-zone-edit-notice`}
            label="Editing zone"
            value={editingZone.name}
            onCreateNew={() => setEditingZone(null)}
            createLabel="New zone"
          />
        )}
        <ZoneForm
          discardOnCancel={discardOnCancel}
          formId={`${formIdPrefix}-zone-form`}
          zone={editingZone}
          onSaved={() => setEditingZone(null)}
          onCancel={() => {
            if (editingZone) {
              setEditingZone(null);
              return;
            }
            onCancel();
          }}
        />
        <SectionListDivider />
        <ZoneList zones={zones} onEdit={editZone} />
      </TabsContent>
      <TabsContent value="carrier" className="mt-5">
        {editingCarrier && (
          <EditModeNotice
            id={`${formIdPrefix}-carrier-edit-notice`}
            label="Editing carrier"
            value={editingCarrier.name}
            onCreateNew={() => setEditingCarrier(null)}
            createLabel="New carrier"
          />
        )}
        <CarrierForm
          discardOnCancel={discardOnCancel}
          formId={`${formIdPrefix}-carrier-form`}
          carrier={editingCarrier}
          onSaved={() => setEditingCarrier(null)}
          onCancel={() => {
            if (editingCarrier) {
              setEditingCarrier(null);
              return;
            }
            onCancel();
          }}
        />
        <SectionListDivider />
        <CarrierList carriers={carriers} onEdit={editCarrier} />
      </TabsContent>
      <TabsContent value="service" className="mt-5">
        {editingService && (
          <EditModeNotice
            id={`${formIdPrefix}-service-edit-notice`}
            label="Editing service"
            value={editingService.name}
            onCreateNew={() => setEditingService(null)}
            createLabel="New service"
          />
        )}
        <ServiceForm
          discardOnCancel={discardOnCancel}
          formId={`${formIdPrefix}-service-form`}
          service={editingService}
          carriers={carriers}
          onSaved={() => setEditingService(null)}
          onCancel={() => {
            if (editingService) {
              setEditingService(null);
              return;
            }
            onCancel();
          }}
        />
        <SectionListDivider />
        <ServiceList services={services} onEdit={editService} />
      </TabsContent>
    </Tabs>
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

function ZoneForm({
  formId,
  zone,
  onSaved,
  onCancel,
  discardOnCancel = false,
}: {
  formId?: string;
  zone?: ShippingZone | null;
  onSaved: () => void;
  onCancel: () => void;
  discardOnCancel?: boolean;
}) {
  const toast = useToast();
  const createZone = useCreateShippingZone();
  const updateZone = useUpdateShippingZone();
  const [postcodeQuery, setPostcodeQuery] = useState('');
  const [showPostcodeSuggestions, setShowPostcodeSuggestions] = useState(false);
  const { data: postcodeSuggestions = [], isLoading: isLoadingPostcodes } =
    useUkAreas(postcodeQuery);
  const defaultValues: ShippingZoneFormInput = zone
    ? {
        name: zone.name,
        code: zone.code,
        country: zone.country,
        postcode_pattern: zone.postcode_pattern,
        is_active: zone.is_active,
      }
    : { name: '', code: '', country: 'UK', postcode_pattern: '', is_active: true };
  const form = useForm<ShippingZoneFormInput, unknown, ShippingZoneFormValues>({
    resolver: zodResolver(shippingZoneSchema),
    defaultValues,
  });

  useEffect(() => {
    form.reset(defaultValues);
    setPostcodeQuery(zone?.postcode_pattern ?? '');
    setShowPostcodeSuggestions(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, zone]);

  const resetZoneForm = () => {
    form.reset(defaultValues);
    setPostcodeQuery(zone?.postcode_pattern ?? '');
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
    const mutation = zone ? updateZone : createZone;
    const payload = zone ? { id: zone.id, payload: values } : values;

    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(zone ? 'Zone updated' : 'Zone created');
        resetZoneForm();
        onSaved();
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  const isPending = createZone.isPending || updateZone.isPending;
  const handleSave = useFormSave(
    form.formState.isDirty,
    isPending,
    form.handleSubmit(onSubmit),
    zone ? 'edit' : 'create',
  );

  return (
    <form id={formId} onSubmit={handleSave} className="space-y-4">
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
        formId={formId}
        onDiscard={() => {
          form.reset();
          setPostcodeQuery('');
        }}
        discardOnCancel={discardOnCancel}
        isDirty={form.formState.isDirty}
        onCancel={onCancel}
        isPending={isPending}
        submitLabel={zone ? 'Update zone' : 'Create zone'}
      />
    </form>
  );
}

function CarrierForm({
  formId,
  carrier,
  onSaved,
  onCancel,
  discardOnCancel = false,
}: {
  formId?: string;
  carrier?: ShippingCarrier | null;
  onSaved: () => void;
  onCancel: () => void;
  discardOnCancel?: boolean;
}) {
  const toast = useToast();
  const createCarrier = useCreateShippingCarrier();
  const updateCarrier = useUpdateShippingCarrier();
  const defaultValues: ShippingCarrierFormInput = carrier
    ? { name: carrier.name, code: carrier.code, is_active: carrier.is_active }
    : { name: '', code: '', is_active: true };
  const form = useForm<ShippingCarrierFormInput, unknown, ShippingCarrierFormValues>({
    resolver: zodResolver(shippingCarrierSchema),
    defaultValues,
  });

  useEffect(() => {
    form.reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carrier, form]);

  const onSubmit = (values: ShippingCarrierFormValues) => {
    const mutation = carrier ? updateCarrier : createCarrier;
    const payload = carrier ? { id: carrier.id, payload: values } : values;

    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(carrier ? 'Carrier updated' : 'Carrier created');
        form.reset(defaultValues);
        onSaved();
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  const isPending = createCarrier.isPending || updateCarrier.isPending;
  const handleSave = useFormSave(
    form.formState.isDirty,
    isPending,
    form.handleSubmit(onSubmit),
    carrier ? 'edit' : 'create',
  );

  return (
    <form id={formId} onSubmit={handleSave} className="space-y-4">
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
        formId={formId}
        onDiscard={() => form.reset()}
        discardOnCancel={discardOnCancel}
        isDirty={form.formState.isDirty}
        onCancel={onCancel}
        isPending={isPending}
        submitLabel={carrier ? 'Update carrier' : 'Create carrier'}
      />
    </form>
  );
}

function ServiceForm({
  formId,
  service,
  carriers,
  onSaved,
  onCancel,
  discardOnCancel = false,
}: {
  formId?: string;
  service?: ShippingService | null;
  carriers: ShippingCarrier[];
  onSaved: () => void;
  onCancel: () => void;
  discardOnCancel?: boolean;
}) {
  const toast = useToast();
  const createService = useCreateShippingService();
  const updateService = useUpdateShippingService();
  const defaultValues: ShippingServiceFormInput = service
    ? {
        carrier_id: service.carrier_id,
        name: service.name,
        code: service.code,
        description: service.description ?? '',
        supports_liquid: service.supports_liquid,
        supports_flammable: service.supports_flammable,
        is_active: service.is_active,
      }
    : {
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

  useEffect(() => {
    form.reset(defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, service]);

  const buildServiceCode = (serviceName: string, carrierId = form.getValues('carrier_id')) => {
    const carrier = carriers.find((item) => item.id === carrierId);
    const carrierCode = carrier?.code ? `${toCode(carrier.code)}_` : '';
    return `${carrierCode}${toCode(serviceName)}`;
  };

  const onSubmit = (values: ShippingServiceFormValues) => {
    const mutation = service ? updateService : createService;
    const valuesWithDescription = { ...values, description: values.description?.trim() || null };
    const payload = service
      ? { id: service.id, payload: valuesWithDescription }
      : valuesWithDescription;

    mutation.mutate(payload as never, {
      onSuccess: () => {
        toast.success(service ? 'Service updated' : 'Service created');
        form.reset(defaultValues);
        onSaved();
      },
      onError: (error) => toast.error(error instanceof Error ? error.message : 'Save failed'),
    });
  };

  const isPending = createService.isPending || updateService.isPending;
  const handleSave = useFormSave(
    form.formState.isDirty,
    isPending,
    form.handleSubmit(onSubmit),
    service ? 'edit' : 'create',
  );

  return (
    <form id={formId} onSubmit={handleSave} className="space-y-4">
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
                <SelectTrigger ref={field.ref}>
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
        formId={formId}
        onDiscard={() => form.reset()}
        discardOnCancel={discardOnCancel}
        isDirty={form.formState.isDirty}
        onCancel={onCancel}
        isPending={isPending}
        submitLabel={service ? 'Update service' : 'Create service'}
      />
    </form>
  );
}

export function RateForm({
  formId,
  rate,
  zones,
  services,
  onSaved,
  onCancel,
  discardOnCancel = false,
}: {
  formId?: string;
  rate?: ShippingRate;
  zones: ShippingZone[];
  services: ShippingService[];
  onSaved: () => void;
  onCancel: () => void;
  discardOnCancel?: boolean;
}) {
  const toast = useToast();
  const createRate = useCreateShippingRate();
  const updateRate = useUpdateShippingRate();
  const form = useForm<ShippingRateFormInput, unknown, ShippingRateFormValues>({
    resolver: zodResolver(shippingRateSchema),
    defaultValues: getRateDefaultValues(rate),
  });

  useEffect(() => {
    form.reset(getRateDefaultValues(rate));
  }, [
    form,
    rate,
    rate?.id,
    rate?.zone_id,
    rate?.zone?.id,
    rate?.service_id,
    rate?.service?.id,
    rate?.parcel_type,
    rate?.weight_from,
    rate?.weight_to,
    rate?.price,
    rate?.is_active,
  ]);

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
  const handleSave = useFormSave(
    form.formState.isDirty,
    isPending,
    form.handleSubmit(onSubmit),
    rate ? 'edit' : 'create',
  );

  return (
    <form id={formId} onSubmit={handleSave} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Zone">
          <Controller
            name="zone_id"
            control={form.control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger ref={field.ref}>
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
                <SelectTrigger ref={field.ref}>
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
                <SelectTrigger ref={field.ref}>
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
          <Input
            type="number"
            min={0}
            step="0.01"
            placeholder="3.99"
            {...form.register('price', { valueAsNumber: true })}
          />
        </Field>
        <Field label="Weight from">
          <Input
            type="number"
            min={0}
            step="0.01"
            placeholder="0.00"
            {...form.register('weight_from', { valueAsNumber: true })}
          />
        </Field>
        <Field label="Weight to">
          <Input
            type="number"
            min={0}
            step="0.01"
            placeholder="1.00"
            {...form.register('weight_to', { valueAsNumber: true })}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className={checkboxClass} {...form.register('is_active')} />
        Active
      </label>
      <FormFooter
        formId={formId}
        onDiscard={() => form.reset()}
        discardOnCancel={discardOnCancel}
        isDirty={form.formState.isDirty}
        onCancel={onCancel}
        isPending={isPending}
        submitLabel={rate ? 'Update rate' : 'Create rate'}
      />
    </form>
  );
}

function SectionListDivider() {
  return <hr className="my-5 border-border" />;
}

function EditModeNotice({
  id,
  label,
  value,
  onCreateNew,
  createLabel,
}: {
  id: string;
  label: string;
  value: string;
  onCreateNew: () => void;
  createLabel: string;
}) {
  return (
    <div
      id={id}
      className="mb-4 flex flex-col gap-3 rounded-md border border-border bg-surface-subtle p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="mt-1 truncate text-sm font-medium">{value}</div>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onCreateNew}>
        {createLabel}
      </Button>
    </div>
  );
}

function ZoneList({
  zones,
  onEdit,
}: {
  zones: ShippingZone[];
  onEdit: (zone: ShippingZone) => void;
}) {
  const toast = useToast();
  const updateZone = useUpdateShippingZone();
  const deleteZone = useDeleteShippingZone();

  return (
    <ConfigList
      emptyText="No zones created"
      headers={['Zone name', 'Code / Country', 'Postcode', 'Status', 'Actions']}
    >
      {zones.map((zone) => (
        <ConfigRow
          key={zone.id}
          title={zone.name}
          description={`${zone.code} / ${zone.country}`}
          descriptionLabel="Code / Country"
          meta={zone.postcode_pattern}
          metaLabel="Postcode"
          isActive={zone.is_active}
          onEdit={() => onEdit(zone)}
          onToggleActive={() =>
            updateZone.mutate(
              { id: zone.id, payload: { is_active: !zone.is_active } },
              {
                onSuccess: () => toast.success(zone.is_active ? 'Zone inactive' : 'Zone active'),
                onError: (error) =>
                  toast.error(error instanceof Error ? error.message : 'Update failed'),
              },
            )
          }
          onDelete={() =>
            deleteZone.mutate(zone.id, {
              onSuccess: () => toast.success('Zone deleted'),
              onError: (error) =>
                toast.error(error instanceof Error ? error.message : 'Delete failed'),
            })
          }
          isMutating={updateZone.isPending || deleteZone.isPending}
        />
      ))}
    </ConfigList>
  );
}

function CarrierList({
  carriers,
  onEdit,
}: {
  carriers: ShippingCarrier[];
  onEdit: (carrier: ShippingCarrier) => void;
}) {
  const toast = useToast();
  const updateCarrier = useUpdateShippingCarrier();
  const deleteCarrier = useDeleteShippingCarrier();

  return (
    <ConfigList
      emptyText="No carriers created"
      headers={['Carrier name', 'Code', 'Services', 'Status', 'Actions']}
    >
      {carriers.map((carrier) => (
        <ConfigRow
          key={carrier.id}
          title={carrier.name}
          description={carrier.code}
          descriptionLabel="Code"
          meta={`${carrier.services?.length ?? 0} service(s)`}
          metaLabel="Services"
          isActive={carrier.is_active}
          onEdit={() => onEdit(carrier)}
          onToggleActive={() =>
            updateCarrier.mutate(
              { id: carrier.id, payload: { is_active: !carrier.is_active } },
              {
                onSuccess: () =>
                  toast.success(carrier.is_active ? 'Carrier inactive' : 'Carrier active'),
                onError: (error) =>
                  toast.error(error instanceof Error ? error.message : 'Update failed'),
              },
            )
          }
          onDelete={() =>
            deleteCarrier.mutate(carrier.id, {
              onSuccess: () => toast.success('Carrier deleted'),
              onError: (error) =>
                toast.error(error instanceof Error ? error.message : 'Delete failed'),
            })
          }
          isMutating={updateCarrier.isPending || deleteCarrier.isPending}
        />
      ))}
    </ConfigList>
  );
}

function ServiceList({
  services,
  onEdit,
}: {
  services: ShippingService[];
  onEdit: (service: ShippingService) => void;
}) {
  const toast = useToast();
  const updateService = useUpdateShippingService();
  const deleteService = useDeleteShippingService();

  return (
    <ConfigList
      emptyText="No services created"
      headers={['Service name', 'Carrier / Code', 'Support', 'Status', 'Actions']}
    >
      {services.map((service) => (
        <ConfigRow
          key={service.id}
          title={service.name}
          description={`${service.carrier?.name ?? 'No carrier'} / ${service.code}`}
          descriptionLabel="Carrier / Code"
          meta={[
            service.supports_liquid ? 'Liquid' : 'No liquid',
            service.supports_flammable ? 'Flammable' : 'No flammable',
          ].join(' / ')}
          metaLabel="Support"
          isActive={service.is_active}
          onEdit={() => onEdit(service)}
          onToggleActive={() =>
            updateService.mutate(
              { id: service.id, payload: { is_active: !service.is_active } },
              {
                onSuccess: () =>
                  toast.success(service.is_active ? 'Service inactive' : 'Service active'),
                onError: (error) =>
                  toast.error(error instanceof Error ? error.message : 'Update failed'),
              },
            )
          }
          onDelete={() =>
            deleteService.mutate(service.id, {
              onSuccess: () => toast.success('Service deleted'),
              onError: (error) =>
                toast.error(error instanceof Error ? error.message : 'Delete failed'),
            })
          }
          isMutating={updateService.isPending || deleteService.isPending}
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
  headers: [string, string, string, string, string];
}) {
  const items = useMemo(() => Children.toArray(children), [children]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const pagedItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const scrollToListTop = useCallback(() => {
    const listRoot = rootRef.current;
    if (!listRoot) return;

    listRoot.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const scrollParent = listRoot.closest(
      '[data-radix-scroll-area-viewport], main, [role="dialog"]',
    );
    if (scrollParent instanceof HTMLElement) {
      scrollParent.scrollTo({ top: listRoot.offsetTop, left: 0, behavior: 'smooth' });
    }
  }, []);

  const goToPage = useCallback(
    (page: number) => {
      setCurrentPage(page);
      window.requestAnimationFrame(scrollToListTop);
    },
    [scrollToListTop],
  );

  const changePageSize = useCallback(
    (size: number) => {
      setPageSize(size);
      setCurrentPage(1);
      window.requestAnimationFrame(scrollToListTop);
    },
    [scrollToListTop],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [items.length]);

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, totalPages));
  }, [totalPages]);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  return (
    <div ref={rootRef} className="space-y-3">
      <div className="space-y-3 lg:space-y-0 lg:rounded-md lg:border">
        <div className="hidden gap-3 border-b bg-background px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_72px_96px] lg:items-center">
          {headers.map((header, index) => (
            <div key={header} className={index === 4 ? 'text-right' : undefined}>
              {header}
            </div>
          ))}
        </div>
        {pagedItems}
      </div>
      <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <Select
            value={pageSize.toString()}
            onValueChange={(value) => changePageSize(Number(value))}
          >
            <SelectTrigger className="h-8 w-[70px]">
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent side="top">
              {[10, 20, 30, 40, 50].map((size) => (
                <SelectItem key={size} value={size.toString()}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs sm:text-sm">
          Showing {(currentPage - 1) * pageSize + 1} to{' '}
          {Math.min(currentPage * pageSize, items.length)} of {items.length}
        </p>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm text-muted-foreground">
          <span className="mr-auto">
            Page {currentPage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => goToPage(Math.max(1, currentPage - 1))}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function ConfigRow({
  title,
  description,
  descriptionLabel,
  meta,
  metaLabel,
  isActive,
  onEdit,
  onToggleActive,
  onDelete,
  isMutating,
}: {
  title: string;
  description: string;
  descriptionLabel: string;
  meta: string;
  metaLabel: string;
  isActive: boolean;
  onEdit: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  isMutating: boolean;
}) {
  return (
    <div className="grid gap-3 rounded-lg border bg-background p-4 shadow-sm lg:rounded-none lg:border-0 lg:border-b lg:px-3 lg:py-3 lg:font-normal lg:text-foreground/70 lg:shadow-none lg:last:border-b-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_72px_96px] lg:items-center">
      <div className="flex min-w-0 items-start justify-between gap-3 lg:block">
        <div className="min-w-0 break-words font-medium lg:text-foreground">{title}</div>
        <div
          className={
            isActive
              ? 'shrink-0 text-xs text-emerald-600 lg:hidden'
              : 'shrink-0 text-xs text-muted-foreground lg:hidden'
          }
        >
          {isActive ? 'Active' : 'Inactive'}
        </div>
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground lg:hidden">
          {descriptionLabel}
        </div>
        <div className="break-words text-sm text-muted-foreground lg:text-foreground/70">
          {description}
        </div>
      </div>
      <div className="min-w-0 space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground lg:hidden">
          {metaLabel}
        </div>
        <div className="break-words text-sm">{meta}</div>
      </div>
      <div
        className={
          isActive
            ? 'hidden text-xs text-emerald-600 lg:block'
            : 'hidden text-xs text-muted-foreground lg:block'
        }
      >
        {isActive ? 'Active' : 'Inactive'}
      </div>
      <div className="flex items-center justify-end gap-1 border-t pt-2 lg:border-t-0 lg:pt-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onToggleActive}
          disabled={isMutating}
          title={isActive ? 'Set inactive' : 'Set active'}
        >
          {isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onEdit} disabled={isMutating}>
          <Edit className="h-4 w-4" />
        </Button>
        <ConfirmDialog
          title={`Delete ${title}`}
          description={`Are you sure you want to delete "${title}"?`}
          confirmText="Delete"
          trigger={
            <Button type="button" variant="ghost" size="icon" disabled={isMutating}>
              <Trash2 className="h-4 w-4 text-red-500" />
            </Button>
          }
          onConfirm={onDelete}
        />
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
  formId,
  onCancel,
  onDiscard,
  discardOnCancel,
  isDirty,
  isPending,
  submitLabel,
}: {
  formId?: string;
  onCancel: () => void;
  onDiscard: () => void;
  discardOnCancel: boolean;
  isDirty: boolean;
  isPending: boolean;
  submitLabel: string;
}) {
  const pageContext = useContext(ShippingPageActionsContext);
  const actionsRef = useRef<HTMLDivElement>(null);
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(isDirty, onDiscard);
  const { requestBack } = useUnsavedChangesGuard({
    backHref: '/shipping-fees',
    isDirty: isDirty,
    isSubmitting: isPending,
  });
  useEffect(() => {
    if (!pageContext) return;
    pageContext.backHandlerRef.current = requestBack;
    return () => {
      if (pageContext.backHandlerRef.current === requestBack)
        pageContext.backHandlerRef.current = null;
    };
  }, [pageContext, requestBack]);

  if (discardOnCancel && pageContext && formId) {
    return (
      <>
        {confirmationDialog}
        {pageContext.container && (
          <Portal.Root container={pageContext.container} asChild>
            <div ref={actionsRef} className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={requestDiscard}
                disabled={!isDirty || isPending}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Discard
              </Button>
              <Button type="submit" form={formId} disabled={isPending}>
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {submitLabel}
              </Button>
            </div>
          </Portal.Root>
        )}
        {pageContext.container && (
          <MobileFormActions
            actionsRef={actionsRef}
            isDirty={isDirty}
            isSubmitting={isPending}
            onBack={requestBack}
            onDiscard={requestDiscard}
            onSave={() => {
              const form = document.getElementById(formId);
              if (form instanceof HTMLFormElement) form.requestSubmit();
            }}
            saveLabel={submitLabel.startsWith('Update') ? 'Update' : 'Create'}
            backLabel="Back to shipping rates"
          />
        )}
      </>
    );
  }

  return (
    <DialogFooter className="gap-2 pt-2 sm:space-x-0">
      {discardOnCancel ? (
        <DiscardButton
          isDirty={isDirty}
          onDiscard={onDiscard}
          disabled={isPending}
          className="w-full sm:w-auto"
        />
      ) : (
        <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit" className="w-full sm:w-auto" disabled={isPending}>
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="h-4 w-4" aria-hidden="true" />
        )}
        {submitLabel}
      </Button>
    </DialogFooter>
  );
}
