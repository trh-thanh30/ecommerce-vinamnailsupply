import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Textarea } from '@repo/ui/textarea';

export function AdminOrderNotesSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Notes</CardTitle>
      </CardHeader>
      <CardContent>
        <Textarea
          value={controller.form.note}
          placeholder="Internal note for this order"
          onChange={(event) => controller.setFormValue('note', event.target.value)}
        />
      </CardContent>
    </Card>
  );
}
