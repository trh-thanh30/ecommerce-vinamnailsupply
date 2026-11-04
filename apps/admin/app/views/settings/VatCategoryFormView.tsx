'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useDiscardConfirmation } from '@/app/components/ui/discard-button';

import {
  useCreateTaxCategory,
  useTaxCategory,
  useUpdateTaxCategory,
} from '@/app/features/tax-categories/hooks/use-tax-categories';
import { taxCategorySchema, type TaxCategoryFormValues } from '@/app/schema/tax-category.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Skeleton } from '@repo/ui/skeleton';
import { ChevronLeft, Loader2, RotateCcw, Save } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';

interface VatCategoryFormViewProps {
  taxCategoryId?: string;
  mode?: 'create' | 'edit';
}

function buildDefaultValues(data?: Partial<TaxCategoryFormValues>): TaxCategoryFormValues {
  return {
    code: data?.code ?? '',
    name: data?.name ?? '',
    description: data?.description ?? '',
    rate: Number(data?.rate ?? 20),
    is_active: data?.is_active ?? true,
    is_default: data?.is_default ?? false,
  };
}

export function VatCategoryFormView({
  taxCategoryId = '',
  mode = 'create',
}: VatCategoryFormViewProps) {
  const router = useRouter();
  const toast = useToast();
  const headerActionsRef = useRef<HTMLDivElement>(null);
  const isEditMode = mode === 'edit';
  const { data, isLoading } = useTaxCategory(taxCategoryId);
  const createTaxCategory = useCreateTaxCategory();
  const updateTaxCategory = useUpdateTaxCategory(taxCategoryId);

  const defaultValues = useMemo(
    () =>
      buildDefaultValues(
        data
          ? {
              code: data.code,
              name: data.name,
              description: data.description ?? '',
              rate: Number(data.rate),
              is_active: data.is_active,
              is_default: data.is_default,
            }
          : undefined,
      ),
    [data],
  );

  const form = useForm<TaxCategoryFormValues>({
    resolver: zodResolver(taxCategorySchema),
    defaultValues,
  });

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  const isSubmitting = createTaxCategory.isPending || updateTaxCategory.isPending;

  const onSubmit = (values: TaxCategoryFormValues) => {
    const payload = {
      code: values.code,
      name: values.name,
      description: values.description?.trim() || undefined,
      rate: values.rate,
      is_active: values.is_active,
      is_default: values.is_default,
    };

    if (isEditMode) {
      updateTaxCategory.mutate(payload, {
        onSuccess: () => {
          toast.success('VAT category updated successfully');
          router.push('/vat');
        },
        onError: (error) => toast.error(error?.message || 'Failed to update VAT category'),
      });
      return;
    }

    createTaxCategory.mutate(payload, {
      onSuccess: () => {
        toast.success('VAT category created successfully');
        router.push('/vat');
      },
      onError: (error) => toast.error(error?.message || 'Failed to create VAT category'),
    });
  };

  const handleDiscard = () => {
    form.reset(defaultValues);
  };

  const { canDiscard, requestDiscard, confirmationDialog } = useDiscardConfirmation(
    form.formState.isDirty,
    handleDiscard,
  );

  const { requestBack: handleBack } = useUnsavedChangesGuard({
    backHref: '/vat',
    isDirty: canDiscard,
    isSubmitting: isSubmitting,
  });

  const handleQuickSubmit = useFormSave(
    canDiscard,
    isSubmitting,
    form.handleSubmit(onSubmit),
    isEditMode ? 'edit' : 'create',
  );

  if (isEditMode && isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10">
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-64" />
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isEditMode && !data) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-medium">VAT category not found.</p>
        <Button asChild variant="outline">
          <Link
            href="/vat"
            onNavigate={(event) => {
              event.preventDefault();
              handleBack();
            }}
          >
            Back to VAT
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      {confirmationDialog}
      <div className="mx-auto max-w-4xl space-y-4 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10 sm:space-y-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
            >
              <Link
                href="/vat"
                onNavigate={(event) => {
                  event.preventDefault();
                  handleBack();
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Back to VAT
              </Link>
            </Button>
            <div className="w-full min-w-0">
              <h2 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
                {isEditMode ? 'Edit VAT Category' : 'Create VAT Category'}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isEditMode
                  ? 'Update this VAT rate and product assignment state.'
                  : 'Create a VAT rate products can use.'}
              </p>
            </div>
          </div>
          <div ref={headerActionsRef} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              type="button"
              onClick={requestDiscard}
              disabled={!canDiscard || isSubmitting}
            >
              <RotateCcw className="h-4 w-4" />
              Discard
            </Button>
            <Button type="submit" form="vat-category-form" disabled={isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEditMode ? 'Update VAT' : 'Create VAT'}
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>VAT Details</CardTitle>
            <CardDescription>
              Code is normalized to uppercase on save. Active categories are available in product
              forms.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form id="vat-category-form" className="space-y-6" onSubmit={handleQuickSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="vat-code">Code</Label>
                  <Input id="vat-code" placeholder="STANDARD" {...form.register('code')} />
                  {form.formState.errors.code && (
                    <p className="text-xs text-destructive">{form.formState.errors.code.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vat-rate">Rate (%)</Label>
                  <Input
                    id="vat-rate"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    placeholder="20"
                    {...form.register('rate', { valueAsNumber: true })}
                  />
                  {form.formState.errors.rate && (
                    <p className="text-xs text-destructive">{form.formState.errors.rate.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="vat-name">Name</Label>
                <Input id="vat-name" placeholder="Standard VAT" {...form.register('name')} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="vat-description">Description</Label>
                <textarea
                  id="vat-description"
                  rows={4}
                  placeholder="Optional description"
                  className="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  {...form.register('description')}
                />
                {form.formState.errors.description && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Controller
                  control={form.control}
                  name="is_active"
                  render={({ field }) => (
                    <label className="flex items-start gap-3 py-1">
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                      />
                      <span className="space-y-1">
                        <span className="block text-sm font-medium">Active</span>
                        <span className="block text-xs text-muted-foreground">
                          Show this VAT category in product forms.
                        </span>
                      </span>
                    </label>
                  )}
                />
                <Controller
                  control={form.control}
                  name="is_default"
                  render={({ field }) => (
                    <label className="flex items-start gap-3 py-1">
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                      />
                      <span className="space-y-1">
                        <span className="block text-sm font-medium">Default</span>
                        <span className="block text-xs text-muted-foreground">
                          Use this as the first VAT choice for new product setup.
                        </span>
                      </span>
                    </label>
                  )}
                />
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <MobileFormActions
        actionsRef={headerActionsRef}
        isDirty={canDiscard}
        isSubmitting={isSubmitting}
        onBack={handleBack}
        onDiscard={requestDiscard}
        onSave={handleQuickSubmit}
        saveLabel={isEditMode ? 'Update' : 'Create'}
        backLabel="Back to vat"
      />
    </>
  );
}
