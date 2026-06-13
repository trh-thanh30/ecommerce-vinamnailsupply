import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { money } from '@/app/features/orders/admin-create/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { SummaryLine } from './form-controls';

const PAYMENT_METHOD_OPTIONS = [
  { value: 'CASH_ON_DELIVERY', label: 'Ship COD' },
  { value: 'STRIPE', label: 'Stripe' },
] as const;

export function AdminOrderShippingAddressSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const { form, subtotal, grandTotal, setFormValue } = controller;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Shipping & Payment</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-md border bg-muted/20 p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Shipping address</h3>
              <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                {form.shipping_address || 'No shipping address selected'}
              </p>
            </div>
            {form.postal_code ? (
              <span className="shrink-0 text-sm font-medium">{form.postal_code}</span>
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-base font-semibold">Payment</h3>
          <div className="space-y-3 rounded-md border p-4">
            <div className="space-y-1.5">
              <Label>Payment method</Label>
              <Select
                value={form.payment_method}
                onValueChange={(value) =>
                  setFormValue('payment_method', value as typeof form.payment_method)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHOD_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <SummaryLine label="Items subtotal" value={money(subtotal)} />
            <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
              <span className="text-sm text-muted-foreground">Discount</span>
              <Input
                type="number"
                min={0}
                step="0.01"
                className="h-8 text-left"
                value={form.discount_amount}
                onChange={(event) =>
                  setFormValue('discount_amount', Number(event.target.value || 0))
                }
              />
            </div>
            <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
              <span className="text-sm text-muted-foreground">Shipping fee</span>
              <Input
                type="number"
                min={0}
                step="0.01"
                className="h-8 text-left"
                value={form.shipping_fee}
                onChange={(event) => setFormValue('shipping_fee', Number(event.target.value || 0))}
              />
            </div>
            <SummaryLine label="Grand total" value={money(grandTotal)} strong />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
