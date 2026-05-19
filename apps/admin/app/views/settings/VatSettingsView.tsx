'use client';

import { useUpdateVatSetting, useVatSetting } from '@/app/features/settings/hooks/use-settings';
import { vatSettingSchema, type VatSettingFormValues } from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DEFAULT_VAT_SETTING_VALUES,
  calculateIncludedVat,
  formatNumeric,
  type VatSetting,
} from '@repo/shared';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Save } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { SettingsPageHeader } from './components/SettingsPageHeader';
import { Field } from './components/StorefrontFormField';

function getDefaultValues(vatSetting?: VatSetting): VatSettingFormValues {
  const values = vatSetting ?? DEFAULT_VAT_SETTING_VALUES;
  return {
    vat_enabled: values.vat_enabled,
    vat_rate: Number(values.vat_rate),
    vat_label: values.vat_label,
    vat_included_label: values.vat_included_label,
  };
}

export function VatSettingsView() {
  const { data: vatSetting, isLoading } = useVatSetting();
  const updateVatSetting = useUpdateVatSetting();
  const toast = useToast();

  const form = useForm<VatSettingFormValues>({
    resolver: zodResolver(vatSettingSchema),
    defaultValues: getDefaultValues(vatSetting),
  });

  useEffect(() => {
    form.reset(getDefaultValues(vatSetting));
  }, [form, vatSetting]);

  const disabled = isLoading || updateVatSetting.isPending;

  const handleSubmit = async (data: VatSettingFormValues) => {
    try {
      await updateVatSetting.mutateAsync(data);
      toast.success('VAT settings updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update VAT settings';
      toast.error(message);
    }
  };

  const getFieldError = (name: string) => {
    const error = form.formState.errors[name as keyof VatSettingFormValues];
    return error ? error.message : undefined;
  };

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="VAT Setting"
        description="Configure VAT display and rates used in cart, checkout, order summaries, and invoices."
        guide="vat"
      >
        <Button
          type="submit"
          form="vat-form"
          className="w-full justify-center gap-2 sm:w-auto"
          disabled={disabled}
        >
          <Save className="h-4 w-4" />
          {updateVatSetting.isPending ? 'Saving...' : 'Save VAT Settings'}
        </Button>
      </SettingsPageHeader>

      <form id="vat-form" onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2 text-2xl font-medium">
                  <span>VAT Display Settings</span>
                  <label className="flex items-center gap-2 text-sm font-medium text-zinc-600">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-zinc-300"
                      disabled={disabled}
                      {...form.register('vat_enabled')}
                    />
                    Enable VAT
                  </label>
                </CardTitle>
                <CardDescription>
                  Configure how VAT is calculated and displayed across your store.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-3">
                  <Field label="VAT rate (%)" error={getFieldError('vat_rate')}>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      disabled={disabled}
                      {...form.register('vat_rate', { valueAsNumber: true })}
                    />
                  </Field>
                  <Field label="VAT label" error={getFieldError('vat_label')}>
                    <Input disabled={disabled} {...form.register('vat_label')} />
                  </Field>
                  <Field label="Included label" error={getFieldError('vat_included_label')}>
                    <Input disabled={disabled} {...form.register('vat_included_label')} />
                  </Field>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-lg">Invoice Preview</CardTitle>
                <CardDescription>
                  See how the VAT settings extract tax from a customer invoice.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center p-4 bg-zinc-50 dark:bg-zinc-950 rounded-lg">
                <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-md p-5 space-y-4 text-xs text-zinc-800 dark:text-zinc-200">
                  {/* Invoice Header */}
                  <div className="flex justify-between items-start border-b border-dashed border-zinc-200 dark:border-zinc-700 pb-3">
                    <div>
                      <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                        STOREFRONT INC.
                      </h4>
                      <p className="text-zinc-500">123 Street Address, London</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-zinc-600 dark:text-zinc-400">INVOICE</p>
                      <p className="text-zinc-500">#INV-10024</p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="text-zinc-500 space-y-0.5">
                    <p className="font-semibold text-zinc-700 dark:text-zinc-300">Billed To:</p>
                    <p>John Doe</p>
                    <p>john.doe@example.com</p>
                  </div>

                  {/* Items Table */}
                  <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 space-y-2">
                    <div className="flex justify-between font-semibold text-zinc-500">
                      <span>Description</span>
                      <span>Amount</span>
                    </div>
                    <div className="flex justify-between">
                      <span>1x Premium T-Shirt</span>
                      <span>£50.00</span>
                    </div>
                    <div className="flex justify-between">
                      <span>1x Wireless Earbuds</span>
                      <span>£50.00</span>
                    </div>
                  </div>

                  {/* Totals */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Subtotal</span>
                      <span>£100.00</span>
                    </div>

                    {form.watch('vat_enabled') && Number(form.watch('vat_rate')) > 0 && (
                      <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span>
                          {form.watch('vat_label') || 'VAT'} ({form.watch('vat_rate')}%)
                        </span>
                        <span>
                          £
                          {formatNumeric(
                            calculateIncludedVat(100, Number(form.watch('vat_rate'))),
                            true,
                          )}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-zinc-200 dark:border-zinc-700 my-1 pt-1.5 flex justify-between font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      <span>Grand Total</span>
                      <span>£{formatNumeric(100, true)}</span>
                    </div>

                    {form.watch('vat_enabled') && Number(form.watch('vat_rate')) > 0 && (
                      <div className="text-right text-[10px] text-zinc-400 italic font-medium">
                        {form.watch('vat_included_label') || 'VAT included'}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
