'use client';

import { AdminOrderCustomerSection } from '@/app/features/orders/admin-editor/components/AdminOrderCustomerSection';
import { AdminOrderEditorHeader } from '@/app/features/orders/admin-editor/components/AdminOrderEditorHeader';
import { AdminOrderDetailsSection } from '@/app/features/orders/admin-editor/components/AdminOrderDetailsSection';
import { AdminOrderProductsSection } from '@/app/features/orders/admin-editor/components/AdminOrderProductsSection';
import { AdminOrderShippingAddressSection } from '@/app/features/orders/admin-editor/components/AdminOrderShippingAddressSection';
import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { Button } from '@repo/ui/button';
import { Loader2 } from 'lucide-react';

export function AdminOrderEditorView({ controller }: { controller: AdminOrderEditorController }) {
  return (
    <div className="mx-auto max-w-6xl space-y-4 ">
      <AdminOrderEditorHeader controller={controller} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-2.5">
          <AdminOrderProductsSection controller={controller} />
          <AdminOrderShippingAddressSection controller={controller} />
        </div>

        <div className="min-w-0 flex flex-col gap-2.5 xl:sticky xl:top-4">
          <AdminOrderCustomerSection controller={controller} />
          <AdminOrderDetailsSection controller={controller} />
          <Button
            size={'lg'}
            className="gap-2 py-2.5 text-sm cursor-pointer  flex-1 w-full"
            disabled={controller.isSubmitting}
            onClick={controller.submit}
          >
            {controller.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {controller.submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
