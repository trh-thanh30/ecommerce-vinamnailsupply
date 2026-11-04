'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { DiscardButton, useDiscardConfirmation } from '@/app/components/ui/discard-button';

import {
  useCreateShippingSetting,
  useShippingSettings,
  useUpdateShippingSetting,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { useToast } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Skeleton } from '@repo/ui/skeleton';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  Droplets,
  Loader2,
  PackageCheck,
  Save,
  Truck,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';

const checkboxClass =
  'h-4 w-4 shrink-0 rounded border-gray-300 text-primary focus:ring-primary disabled:opacity-50';

export function ShippingSettingFormView({ settingId }: { settingId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const isEditing = Boolean(settingId);
  const { data: settings = [], isLoading } = useShippingSettings(isEditing);
  const setting = isEditing ? settings.find((item) => item.id === settingId) : undefined;
  const createSetting = useCreateShippingSetting();
  const updateSetting = useUpdateShippingSetting();
  const [name, setName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(150);
  const [regularEnabled, setRegularEnabled] = useState(true);
  const [regularFee, setRegularFee] = useState(8);
  const [regularThreshold, setRegularThreshold] = useState(150);
  const [combineRegularFeeWithMeasured, setCombineRegularFeeWithMeasured] = useState(false);
  const [liquidEnabled, setLiquidEnabled] = useState(true);
  const [liquidFee, setLiquidFee] = useState(8);
  const [liquidUnits, setLiquidUnits] = useState(4);
  const [isDefault, setIsDefault] = useState(false);
  const isPending = createSetting.isPending || updateSetting.isPending;
  const isDirty =
    name !== (setting?.name ?? '') ||
    enabled !== (setting?.free_shipping_enabled ?? true) ||
    threshold !== Number(setting?.free_shipping_min_order_value ?? 150) ||
    regularEnabled !== (setting?.regular_shipping_enabled ?? true) ||
    regularFee !== Number(setting?.regular_shipping_fee ?? 8) ||
    regularThreshold !== Number(setting?.regular_free_shipping_min_order_value ?? 150) ||
    combineRegularFeeWithMeasured !== (setting?.combine_regular_fee_with_measured ?? false) ||
    liquidEnabled !== (setting?.liquid_shipping_enabled ?? true) ||
    liquidFee !== Number(setting?.liquid_shipping_fee_per_package ?? 8) ||
    liquidUnits !== Number(setting?.liquid_units_per_package ?? 4) ||
    isDefault !== (setting?.is_default ?? false);

  const handleDiscard = useCallback(() => {
    setName(setting?.name ?? '');
    setEnabled(setting?.free_shipping_enabled ?? true);
    setThreshold(Number(setting?.free_shipping_min_order_value ?? 150));
    setRegularEnabled(setting?.regular_shipping_enabled ?? true);
    setRegularFee(Number(setting?.regular_shipping_fee ?? 8));
    setRegularThreshold(Number(setting?.regular_free_shipping_min_order_value ?? 150));
    setCombineRegularFeeWithMeasured(setting?.combine_regular_fee_with_measured ?? false);
    setLiquidEnabled(setting?.liquid_shipping_enabled ?? true);
    setLiquidFee(Number(setting?.liquid_shipping_fee_per_package ?? 8));
    setLiquidUnits(Number(setting?.liquid_units_per_package ?? 4));
    setIsDefault(setting?.is_default ?? false);
  }, [setting]);

  useEffect(() => {
    handleDiscard();
  }, [handleDiscard]);

  const isInvalid =
    name.trim().length === 0 ||
    threshold < 0 ||
    regularFee < 0 ||
    regularThreshold < 0 ||
    liquidFee < 0 ||
    liquidUnits < 1;

  const headerActionsRef = useRef<HTMLDivElement>(null);
  const { requestBack } = useUnsavedChangesGuard({
    backHref: '/shipping-fees',
    isDirty: isDirty,
    isSubmitting: isPending,
  });
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(isDirty, handleDiscard);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isInvalid) {
      const firstInvalidId = !name.trim()
        ? 'shipping-setting-name'
        : threshold < 0
          ? 'shipping-setting-threshold'
          : regularFee < 0
            ? 'regular-shipping-fee'
            : regularThreshold < 0
              ? 'regular-free-threshold'
              : liquidFee < 0
                ? 'liquid-shipping-fee'
                : 'liquid-units-per-package';
      document.getElementById(firstInvalidId)?.focus();
      toast.error('Please check the shipping settings');
      return;
    }

    const payload = {
      name: name.trim(),
      free_shipping_enabled: enabled,
      free_shipping_min_order_value: threshold,
      regular_shipping_enabled: regularEnabled,
      regular_shipping_fee: regularFee,
      regular_free_shipping_min_order_value: regularThreshold,
      combine_regular_fee_with_measured: combineRegularFeeWithMeasured,
      liquid_shipping_enabled: liquidEnabled,
      liquid_shipping_fee_per_package: liquidFee,
      liquid_units_per_package: liquidUnits,
      is_default: isDefault,
    };

    try {
      if (settingId) {
        await updateSetting.mutateAsync({ id: settingId, payload });
        toast.success('Shipping setting updated successfully');
      } else {
        await createSetting.mutateAsync(payload);
        toast.success('Shipping setting created successfully');
      }
      router.push('/shipping-fees');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save shipping setting');
    }
  };

  const handleSave = useFormSave(isDirty, isPending, handleSubmit, isEditing ? 'edit' : 'create');

  if (isEditing && isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-140 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (isEditing && !setting) {
    return (
      <div className="mx-auto flex min-h-80 max-w-xl flex-col items-center justify-center rounded-lg border bg-card p-8 text-center">
        <Truck className="h-8 w-8 text-muted-foreground" />
        <h2 className="mt-4 text-xl font-semibold">Shipping setting not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This policy may have been deleted or is no longer available.
        </p>
        <Button asChild className="mt-6">
          <Link href="/shipping-fees">Back to Shipping</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      id="shipping-setting-form"
      onSubmit={handleSave}
      className="mx-auto max-w-6xl space-y-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-12"
    >
      {confirmationDialog}
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link
              href="/shipping-fees"
              onNavigate={(event) => {
                event.preventDefault();
                requestBack();
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to shipping settings
            </Link>
          </Button>
          <div className="w-full min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {isEditing ? 'Edit Shipping Setting' : 'Create Shipping Setting'}
              </h1>
              {setting?.is_default && <Badge variant="success">Current default</Badge>}
            </div>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Configure regular product shipping, measured-cart behaviour, liquid packaging, and the
              policy used by checkout.
            </p>
          </div>
        </div>
        <div ref={headerActionsRef} className="flex flex-col gap-2 sm:flex-row">
          <DiscardButton isDirty={isDirty} onDiscard={handleDiscard} disabled={isPending}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Discard
          </DiscardButton>
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isEditing ? 'Save Changes' : 'Create Setting'}
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <PolicyCard
            icon={<PackageCheck className="h-5 w-5" />}
            title="Policy identity"
            description="Name this version and control the legacy order-value free-shipping rule."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" htmlFor="shipping-setting-name" className="sm:col-span-2">
                <Input
                  id="shipping-setting-name"
                  value={name}
                  maxLength={120}
                  disabled={isPending}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Default shipping policy"
                  autoFocus={!isEditing}
                />
              </Field>
              <Field label="Legacy free shipping threshold" htmlFor="shipping-setting-threshold">
                <Input
                  id="shipping-setting-threshold"
                  type="number"
                  min={0}
                  step="0.01"
                  value={threshold}
                  disabled={isPending || !enabled}
                  onChange={(event) => setThreshold(Number(event.target.value))}
                />
              </Field>
              <RuleToggle
                title="Enable legacy rule"
                description="Apply free shipping when eligible carts reach the threshold."
                checked={enabled}
                disabled={isPending}
                onChange={setEnabled}
              />
            </div>
          </PolicyCard>

          <PolicyCard
            icon={<Boxes className="h-5 w-5" />}
            title="Regular product shipping"
            description="Flat-rate rules for products that are not liquid, flammable, or big size."
            action={
              <input
                type="checkbox"
                className={checkboxClass}
                checked={regularEnabled}
                disabled={isPending}
                aria-label="Enable regular product shipping"
                onChange={(event) => setRegularEnabled(event.target.checked)}
              />
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Regular shipping fee" htmlFor="regular-shipping-fee">
                <Input
                  id="regular-shipping-fee"
                  type="number"
                  min={0}
                  step="0.01"
                  value={regularFee}
                  disabled={isPending || !regularEnabled}
                  onChange={(event) => setRegularFee(Number(event.target.value))}
                />
              </Field>
              <Field label="Free regular shipping from" htmlFor="regular-free-threshold">
                <Input
                  id="regular-free-threshold"
                  type="number"
                  min={0}
                  step="0.01"
                  value={regularThreshold}
                  disabled={isPending || !regularEnabled}
                  onChange={(event) => setRegularThreshold(Number(event.target.value))}
                />
              </Field>
              <div className="sm:col-span-2">
                <RuleToggle
                  title="Add regular fee with measured shipping"
                  description="Mixed carts add the regular fee on top of weight-based shipping."
                  checked={combineRegularFeeWithMeasured}
                  disabled={isPending}
                  onChange={setCombineRegularFeeWithMeasured}
                />
              </div>
            </div>
          </PolicyCard>

          <PolicyCard
            icon={<Droplets className="h-5 w-5" />}
            title="Liquid package shipping"
            description="Package-fee rules used instead of weight-based rates for liquid products."
            action={
              <input
                type="checkbox"
                className={checkboxClass}
                checked={liquidEnabled}
                disabled={isPending}
                aria-label="Enable liquid package shipping"
                onChange={(event) => setLiquidEnabled(event.target.checked)}
              />
            }
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Liquid fee per package" htmlFor="liquid-shipping-fee">
                <Input
                  id="liquid-shipping-fee"
                  type="number"
                  min={0}
                  step="0.01"
                  value={liquidFee}
                  disabled={isPending || !liquidEnabled}
                  onChange={(event) => setLiquidFee(Number(event.target.value))}
                />
              </Field>
              <Field label="Liquid units per package" htmlFor="liquid-units-per-package">
                <Input
                  id="liquid-units-per-package"
                  type="number"
                  min={1}
                  step="1"
                  value={liquidUnits}
                  disabled={isPending || !liquidEnabled}
                  onChange={(event) => setLiquidUnits(Number(event.target.value))}
                />
              </Field>
            </div>
          </PolicyCard>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6">
          <Card className="overflow-hidden border-border/70">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Truck className="h-4 w-4 text-primary" /> Policy preview
              </CardTitle>
              <CardDescription>How this policy will behave after saving.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <PreviewRow
                label="Regular products"
                value={
                  regularEnabled
                    ? `£${regularFee.toFixed(2)} · free from £${regularThreshold.toFixed(2)}`
                    : 'Disabled'
                }
                enabled={regularEnabled}
              />
              <PreviewRow
                label="Liquid packages"
                value={
                  liquidEnabled
                    ? `£${liquidFee.toFixed(2)} per ${liquidUnits} unit${liquidUnits === 1 ? '' : 's'}`
                    : 'Disabled'
                }
                enabled={liquidEnabled}
              />
              <PreviewRow
                label="Mixed measured carts"
                value={combineRegularFeeWithMeasured ? 'Adds regular fee' : 'Measured rate only'}
                enabled={combineRegularFeeWithMeasured}
              />
              <RuleToggle
                title="Set as default"
                description="Checkout and cart quotes use this policy."
                checked={isDefault}
                disabled={isPending}
                onChange={setIsDefault}
              />
            </CardContent>
          </Card>
        </aside>
      </div>
      <MobileFormActions
        actionsRef={headerActionsRef}
        isDirty={isDirty}
        isSubmitting={isPending}
        onBack={requestBack}
        onDiscard={requestDiscard}
        onSave={() =>
          document.getElementById('shipping-setting-form') instanceof HTMLFormElement &&
          (document.getElementById('shipping-setting-form') as HTMLFormElement).requestSubmit()
        }
        saveLabel={isEditing ? 'Update' : 'Create'}
        backLabel="Back to shipping settings"
      />
    </form>
  );
}

function PolicyCard({
  icon,
  title,
  description,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="border-b bg-background">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0 text-foreground">{icon}</div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="mt-1">{description}</CardDescription>
            </div>
          </div>
          {action}
        </div>
      </CardHeader>
      <CardContent className="pt-6">{children}</CardContent>
    </Card>
  );
}

function Field({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`space-y-2 ${className ?? ''}`}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function RuleToggle({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex h-full cursor-pointer items-center justify-between gap-4 rounded-md border bg-background px-4 py-3">
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
          {description}
        </span>
      </span>
      <input
        type="checkbox"
        className={checkboxClass}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function PreviewRow({ label, value, enabled }: { label: string; value: string; enabled: boolean }) {
  return (
    <div className="flex items-start gap-3 border-b pb-3 last:border-b-0 last:pb-0">
      <CheckCircle2
        className={
          enabled
            ? 'mt-0.5 h-4 w-4 shrink-0 text-foreground'
            : 'mt-0.5 h-4 w-4 shrink-0 text-muted-foreground'
        }
      />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="mt-1 break-words font-medium">{value}</p>
      </div>
    </div>
  );
}
