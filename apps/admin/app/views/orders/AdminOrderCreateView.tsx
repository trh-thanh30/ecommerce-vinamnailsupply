'use client';

import { AdminOrderCustomerSection } from '@/app/features/orders/admin-create/components/AdminOrderCustomerSection';
import { AdminOrderConfirmationSection } from '@/app/features/orders/admin-create/components/AdminOrderConfirmationSection';
import { AdminOrderHeader } from '@/app/features/orders/admin-create/components/AdminOrderHeader';
import { AdminOrderNotesSection } from '@/app/features/orders/admin-create/components/AdminOrderNotesSection';
import { AdminOrderProductsSection } from '@/app/features/orders/admin-create/components/AdminOrderProductsSection';
import { AdminOrderShippingAddressSection } from '@/app/features/orders/admin-create/components/AdminOrderShippingAddressSection';
import { AdminOrderTotalsSection } from '@/app/features/orders/admin-create/components/AdminOrderTotalsSection';
import { useAdminOrderCreateForm } from '@/app/features/orders/admin-create/use-admin-order-create-form';

export function AdminOrderCreateView() {
  const controller = useAdminOrderCreateForm();

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-12">
      <AdminOrderHeader controller={controller} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <AdminOrderConfirmationSection controller={controller} />
          <AdminOrderProductsSection controller={controller} />
          <AdminOrderShippingAddressSection controller={controller} />
        </div>

        <div className="min-w-0 space-y-4 xl:sticky xl:top-4">
          <AdminOrderCustomerSection controller={controller} />
          <AdminOrderTotalsSection controller={controller} />
          <AdminOrderNotesSection controller={controller} />
        </div>
      </div>
    </div>
  );
}
