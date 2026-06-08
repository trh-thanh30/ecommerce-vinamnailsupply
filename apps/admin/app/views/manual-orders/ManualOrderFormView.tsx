'use client';

import { useManualOrderForm } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { ManualOrderCustomerSection } from './components/ManualOrderCustomerSection';
import { ManualOrderHeader } from './components/ManualOrderHeader';
import { ManualOrderInvoiceSection } from './components/ManualOrderInvoiceSection';
import { ManualOrderItemEditorDialog } from './components/ManualOrderItemEditorDialog';
import { ManualOrderItemsSection } from './components/ManualOrderItemsSection';
import { ManualOrderShippingAddressSection } from './components/ManualOrderShippingAddressSection';
import { ManualOrderTotalsSection } from './components/ManualOrderTotalsSection';

interface ManualOrderFormViewProps {
  mode: 'create' | 'edit';
  manualOrderCode?: string;
}

export function ManualOrderFormView({ mode, manualOrderCode }: ManualOrderFormViewProps) {
  const controller = useManualOrderForm({ mode, manualOrderCode });

  if (mode === 'edit' && controller.isLoading) {
    return <div className="py-12 text-center text-muted-foreground">Loading manual order...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      <ManualOrderHeader controller={controller} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <ManualOrderCustomerSection controller={controller} />
          <ManualOrderShippingAddressSection controller={controller} />
          <ManualOrderItemsSection controller={controller} />
          <ManualOrderItemEditorDialog controller={controller} />
        </div>

        <div className="min-w-0 space-y-5">
          <ManualOrderInvoiceSection controller={controller} />
          <ManualOrderTotalsSection controller={controller} />
        </div>
      </div>
    </div>
  );
}
