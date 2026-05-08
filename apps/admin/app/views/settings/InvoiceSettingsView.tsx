'use client';

import {
  useInvoiceSetting,
  useUpdateInvoiceSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type InvoiceSettingFormValues } from '@/app/schema/settings.schema';
import { useToast } from '@repo/shared';
import { InvoiceSettingForm } from './components/InvoiceSettingForm';
import { SettingsPageHeader } from './components/SettingsPageHeader';

import { Monitor, Smartphone } from 'lucide-react';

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

      <div className="hidden md:block">
        <InvoiceSettingForm
          setting={invoiceSetting}
          isLoading={isInvoiceSettingLoading}
          isPending={updateInvoiceSetting.isPending}
          onSubmit={handleInvoiceSubmit}
        />
      </div>

      {/* Mobile Notice */}
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center md:hidden">
        <div className="relative mb-6">
          <Monitor className="h-16 w-16 text-muted-foreground" />
          <Smartphone className="absolute -bottom-2 -right-2 h-8 w-8 rounded-md border bg-background p-1 text-primary shadow-sm" />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-foreground">Desktop optimized</h3>
        <p className="mx-auto max-w-xs text-sm text-muted-foreground">
          Invoice settings involve complex layouts and live PDF previews that are best managed on a
          larger screen.
        </p>
        <div className="mt-8 flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
          </span>
          Please switch to a desktop or tablet
        </div>
      </div>
    </div>
  );
}
