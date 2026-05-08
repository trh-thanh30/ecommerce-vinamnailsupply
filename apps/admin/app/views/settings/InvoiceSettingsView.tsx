'use client';

import {
  useInvoiceSetting,
  useUpdateInvoiceSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type InvoiceSettingFormValues } from '@/app/schema/settings.schema';
import { useToast } from '@repo/shared';
import { InvoiceSettingForm } from './components/InvoiceSettingForm';
import { SettingsPageHeader } from './components/SettingsPageHeader';
export function InvoiceSettingsView() {
  const { data: invoiceSetting, isLoading: isInvoiceSettingLoading } = useInvoiceSetting();
  const updateInvoiceSetting = useUpdateInvoiceSetting();
  const toast = useToast();

  const handleInvoiceSubmit = async (data: InvoiceSettingFormValues) => {
    try {
      await updateInvoiceSetting.mutateAsync(data);
      toast.success('Invoice template updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update invoice template';
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Invoice Setting"
        description="Customize invoice content, labels, style, and generated PDF behavior."
        guide="invoice"
      />

      <InvoiceSettingForm
        setting={invoiceSetting}
        isLoading={isInvoiceSettingLoading}
        isPending={updateInvoiceSetting.isPending}
        onSubmit={handleInvoiceSubmit}
      />
    </div>
  );
}
