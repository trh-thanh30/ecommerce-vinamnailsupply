'use client';

import { AdminOrderCustomerSection } from '@/app/features/orders/admin-create/components/AdminOrderCustomerSection';
import { AdminOrderHeader } from '@/app/features/orders/admin-create/components/AdminOrderHeader';
import { AdminOrderNotesSection } from '@/app/features/orders/admin-create/components/AdminOrderNotesSection';
import { AdminOrderProductsSection } from '@/app/features/orders/admin-create/components/AdminOrderProductsSection';
import { AdminOrderShippingAddressSection } from '@/app/features/orders/admin-create/components/AdminOrderShippingAddressSection';
import { useAdminOrderCreateForm } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Button } from '@repo/ui/button';
import { Loader2 } from 'lucide-react';

export function AdminOrderCreateView() {
  const controller = useAdminOrderCreateForm();

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-12">
      <AdminOrderHeader controller={controller} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-2.5">
          <AdminOrderProductsSection controller={controller} />
          <AdminOrderShippingAddressSection controller={controller} />
        </div>

        <div className="min-w-0 flex flex-col gap-2.5 xl:sticky xl:top-4">
          <AdminOrderCustomerSection controller={controller} />
          <AdminOrderNotesSection controller={controller} />
          <Button
            size={'lg'}
            className="gap-2 py-2.5 text-sm cursor-pointer  flex-1 w-full"
            disabled={controller.isSubmitting}
            onClick={controller.submit}
          >
            {controller.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Order
          </Button>
        </div>
      </div>
    </div>
  );
}
