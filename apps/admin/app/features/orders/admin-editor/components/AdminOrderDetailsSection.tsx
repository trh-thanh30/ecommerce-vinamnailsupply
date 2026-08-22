import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import { DEFAULT_SELLER_NAME, DEFAULT_SELLER_PHONE } from '@repo/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { DateTimePicker } from '@repo/ui/date-time-picker';
import { Input } from '@repo/ui/input';
import { Textarea } from '@repo/ui/textarea';
import { AlertTriangle } from 'lucide-react';

export function AdminOrderDetailsSection({
  controller,
}: {
  controller: AdminOrderEditorController;
}) {
  const expectedInvoicePrefix =
    controller.form.fulfillment_method === 'PICKUP' && controller.form.payment_type === 'CASH'
      ? 'INV'
      : 'ORD';

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Order details</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {controller.canShowField('seller') ? (
          <div className="space-y-1.5">
            <label htmlFor="order-editor-seller-name" className="text-sm font-medium">
              Seller By
            </label>
            <Input
              id="order-editor-seller-name"
              value={controller.form.seller_name}
              maxLength={100}
              placeholder={`Seller By (default: ${DEFAULT_SELLER_NAME})`}
              onChange={(event) => controller.setFormValue('seller_name', event.target.value)}
              disabled={!controller.canEditField('seller')}
            />
            {controller.errors.seller_name ? (
              <p className="text-xs text-destructive">{controller.errors.seller_name}</p>
            ) : null}
          </div>
        ) : null}

        {controller.canShowField('seller') ? (
          <div className="space-y-1.5">
            <label htmlFor="order-editor-seller-phone" className="text-sm font-medium">
              Seller phone
            </label>
            <Input
              id="order-editor-seller-phone"
              value={controller.form.seller_phone}
              maxLength={40}
              placeholder={`Seller phone (default: ${DEFAULT_SELLER_PHONE})`}
              onChange={(event) => controller.setFormValue('seller_phone', event.target.value)}
              disabled={!controller.canEditField('seller')}
            />
            {controller.errors.seller_phone ? (
              <p className="text-xs text-destructive">{controller.errors.seller_phone}</p>
            ) : null}
          </div>
        ) : null}

        {controller.canShowField('invoice_number') ? (
          <div className="space-y-1.5">
            <label htmlFor="order-editor-invoice-number" className="text-sm font-medium">
              Invoice number
            </label>
            <Input
              id="order-editor-invoice-number"
              value={controller.form.invoice_number}
              maxLength={50}
              placeholder={`${expectedInvoicePrefix}-2026-00001`}
              onChange={(event) =>
                controller.setFormValue('invoice_number', event.target.value.toUpperCase())
              }
              disabled={!controller.canEditField('invoice_number')}
            />
            <p className="text-xs text-muted-foreground">
              Must start with {expectedInvoicePrefix} to match this order type.
            </p>
            {controller.form.invoice_number.trim() ? (
              <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  This invoice number will be issued immediately and cannot be reused, even if
                  payment later fails or the order is cancelled.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Optional. If left empty, an invoice number will be generated when payment is
                confirmed.
              </p>
            )}
            {controller.errors.invoice_number ? (
              <p className="text-xs text-destructive">{controller.errors.invoice_number}</p>
            ) : null}
          </div>
        ) : null}

        {controller.canShowField('created_at') ? (
          <div className="space-y-1.5">
            <label htmlFor="order-editor-created-at" className="text-sm font-medium">
              Date create
            </label>
            <DateTimePicker
              id="order-editor-created-at"
              value={controller.form.created_at}
              onChange={(value) => controller.setFormValue('created_at', value || '')}
              placeholder="yyyy-mm-dd hh:mm"
              disabled={!controller.canEditField('created_at')}
            />
            <p className="text-xs text-muted-foreground">Uses the current date if empty</p>
            {controller.errors.created_at ? (
              <p className="text-xs text-destructive">{controller.errors.created_at}</p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="order-editor-note" className="text-sm font-medium">
            Notes
          </label>
          <Textarea
            id="order-editor-note"
            value={controller.form.note}
            placeholder="Internal note for this order"
            onChange={(event) => controller.setFormValue('note', event.target.value)}
            disabled={!controller.canEditField('note')}
          />
        </div>
      </CardContent>
    </Card>
  );
}
