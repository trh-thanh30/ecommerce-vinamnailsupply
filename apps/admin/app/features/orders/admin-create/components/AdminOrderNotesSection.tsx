import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Textarea } from '@repo/ui/textarea';

export function AdminOrderNotesSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Order details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="create-order-invoice-number" className="text-sm font-medium">
            Invoice number
          </label>
          <Input
            id="create-order-invoice-number"
            value={controller.form.invoice_number}
            maxLength={50}
            placeholder="Invoice number"
            onChange={(event) =>
              controller.setFormValue('invoice_number', event.target.value.toUpperCase())
            }
          />
          <p className="text-xs text-muted-foreground">Auto-generated if empty</p>
          {controller.errors.invoice_number ? (
            <p className="text-xs text-destructive">{controller.errors.invoice_number}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="create-order-note" className="text-sm font-medium">
            Notes
          </label>
          <Textarea
            id="create-order-note"
            value={controller.form.note}
            placeholder="Internal note for this order"
            onChange={(event) => controller.setFormValue('note', event.target.value)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
