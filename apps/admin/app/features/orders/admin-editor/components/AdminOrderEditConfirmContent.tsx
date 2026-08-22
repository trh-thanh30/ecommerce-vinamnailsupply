import type { AdminOrderEditPreview } from '@repo/shared';
import { AlertTriangle, Boxes, CreditCard, FileWarning, ListChecks } from 'lucide-react';

const FIELD_LABELS: Record<string, string> = {
  items: 'Product lines',
  customer_id: 'Customer',
  address_id: 'Saved address',
  receiver_name: 'Customer name',
  email: 'Customer email',
  receiver_phone: 'Customer phone',
  shipping_address: 'Billing address',
  zip_code: 'Postcode',
  discount_amount: 'Discount',
  shipping_fee: 'Shipping fee',
  note: 'Order note',
};

export function AdminOrderEditConfirmContent({
  preview,
  reason,
}: {
  preview: AdminOrderEditPreview;
  reason: string;
}) {
  const impacts = [
    preview.impacts.inventory && {
      label: 'Inventory reconciliation',
      description: 'Stock movements will be adjusted transaction-safely.',
      icon: Boxes,
    },
    preview.impacts.payment && {
      label: 'Payment reconciliation',
      description: 'Outstanding or pending payment data may be updated.',
      icon: CreditCard,
    },
    preview.impacts.invoice && {
      label: 'Invoice correction',
      description: 'The issued invoice will be marked as requiring correction.',
      icon: FileWarning,
    },
  ].filter(Boolean) as Array<{
    label: string;
    description: string;
    icon: typeof Boxes;
  }>;

  return (
    <div className="space-y-4 text-left">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <ListChecks className="h-4 w-4" />
          Changes to apply
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {preview.changed_fields.map((field) => (
            <span
              key={field}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              {FIELD_LABELS[field] || field}
            </span>
          ))}
        </div>
      </div>

      {impacts.length ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Reconciliation triggered
          </div>
          <div className="mt-2 space-y-2">
            {impacts.map(({ label, description, icon: Icon }) => (
              <div key={label} className="flex items-start gap-2 text-sm">
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-amber-800">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
        <span className="font-medium text-slate-900">Audit reason:</span>{' '}
        <span className="text-slate-600">{reason}</span>
      </div>
    </div>
  );
}
