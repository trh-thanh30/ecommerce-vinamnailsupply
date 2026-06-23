import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { calculateAdminOrderIncludedVat, money } from '@/app/features/orders/admin-create/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { NumberField, SummaryLine } from './form-controls';

export function AdminOrderTotalsSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const { form, items, subtotal, grandTotal, setFormValue } = controller;
  const vatAmount = calculateAdminOrderIncludedVat(items, grandTotal);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Totals</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <SummaryLine label="Subtotal" value={money(subtotal)} />
        <NumberField
          label="Discount"
          value={form.discount_amount}
          onChange={(value) => setFormValue('discount_amount', value)}
        />
        <NumberField
          label="Shipping fee"
          value={form.shipping_fee}
          onChange={(value) => setFormValue('shipping_fee', value)}
        />
        {vatAmount > 0 ? <SummaryLine label="VAT included" value={money(vatAmount)} /> : null}
        <SummaryLine label="Grand total" value={money(grandTotal)} strong />
      </CardContent>
    </Card>
  );
}
