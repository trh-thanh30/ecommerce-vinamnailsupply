import type { AdminOrderEditorController } from '@/app/features/orders/admin-editor/model/controller';
import {
  calculateAdminOrderIncludedVat,
  MIXED_PAYMENT_FIELDS,
  money,
  PAYMENT_METHOD_OPTIONS,
} from '@/app/features/orders/admin-editor/utils/utils';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { NumericInput } from '@repo/ui/numeric-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  Banknote,
  Calculator,
  CreditCard,
  Landmark,
  Link2,
  Loader2,
  Shuffle,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { SummaryLine } from './form-controls';

const paymentMethodIcons = {
  CASH: Banknote,
  CARD: CreditCard,
  BANK_TRANSFER: Landmark,
  STRIPE: Link2,
  MIXED: Shuffle,
  CASH_ON_DELIVERY: Truck,
} as const;

export function AdminOrderShippingAddressSection({
  controller,
}: {
  controller: AdminOrderEditorController;
}) {
  const {
    form,
    subtotal,
    grandTotal,
    isCalculatingShipping,
    shippingQuote,
    shippingFeeSource,
    calculateShipping,
    setFormValue,
  } = controller;
  const discountAmount = Math.max(0, form.discount_amount || 0);
  const shippingFee = Math.max(0, form.shipping_fee || 0);
  const totalBeforeDiscount = subtotal + shippingFee;
  const hasDiscount = discountAmount > 0;
  const vatAmount = calculateAdminOrderIncludedVat(controller.items, grandTotal);
  const showVat = vatAmount > 0;
  const allocatedPayment = Object.values(form.payment_allocations).reduce(
    (sum, amount) => sum + Number(amount || 0),
    0,
  );
  const remainingPayment = Math.round((grandTotal - allocatedPayment) * 100) / 100;
  const canEditFulfillment = controller.canEditField('fulfillment_method');
  const canEditPayment = controller.canEditField('payment_method');
  const canEditDiscount = controller.canEditField('discount_amount');
  const canEditShippingFee = controller.canEditField('shipping_fee');

  return (
    <Card>
      <CardHeader className="md:p-6 p-3.5">
        <CardTitle className="text-base ">Shipping & Payment</CardTitle>
      </CardHeader>
      <CardContent className="md:space-y-6 space-y-4 md:p-6 p-3.5">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-2 rounded-md bg-muted/30 p-1.5">
          <button
            type="button"
            disabled={!canEditFulfillment}
            onClick={() => setFormValue('fulfillment_method', 'SHIPPING')}
            className={`flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-sm border px-3 text-left transition-colors ${
              form.fulfillment_method === 'SHIPPING'
                ? 'border-primary bg-background text-primary shadow-sm'
                : 'border-transparent text-muted-foreground hover:bg-background/70'
            }`}
          >
            <Truck className="h-4 w-4 shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">Shipping</span>
              <span className="block text-xs">Deliver to customer</span>
            </span>
          </button>
          <button
            type="button"
            disabled={!canEditFulfillment}
            onClick={() => setFormValue('fulfillment_method', 'PICKUP')}
            className={`flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-sm border px-3 text-left transition-colors ${
              form.fulfillment_method === 'PICKUP'
                ? 'border-primary bg-background text-primary shadow-sm'
                : 'border-transparent text-muted-foreground hover:bg-background/70'
            }`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">In-store pickup</span>
              <span className="block text-xs">Walk-in sale, no delivery</span>
            </span>
          </button>
        </div>

        {form.fulfillment_method === 'SHIPPING' ? (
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
        ) : (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 md:p-4 p-2 text-sm text-emerald-900">
            There is no need to provide any shipping information for this order. No physical
            shipment is required, and you will not be charged any delivery fees. Shipping cost:
            £0.00.
          </div>
        )}

        <div>
          <h3 className="mb-4 text-base font-semibold">Payment</h3>
          <div className="space-y-3 rounded-md border p-4">
            <div className="space-y-1.5">
              <Label>Payment method</Label>
              <Select
                value={form.payment_type}
                disabled={!canEditPayment}
                onValueChange={(value) =>
                  setFormValue('payment_type', value as typeof form.payment_type)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHOD_OPTIONS.filter(
                    (option) =>
                      (form.fulfillment_method === 'SHIPPING' ||
                        option.value !== 'CASH_ON_DELIVERY') &&
                      (controller.mode === 'create' ||
                        !canEditPayment ||
                        !['STRIPE', 'MIXED'].includes(option.value)),
                  ).map((option) => {
                    const Icon = paymentMethodIcons[option.value];

                    return (
                      <SelectItem key={option.value} value={option.value}>
                        <span className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                          <span>{option.label}</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {form.payment_type === 'MIXED' ? (
              <div className="space-y-3 rounded-md border   p-3">
                {MIXED_PAYMENT_FIELDS.map(({ method, label }) => (
                  <div
                    key={method}
                    className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px]"
                  >
                    <Label htmlFor={`payment-${method.toLowerCase()}`}>{label}</Label>
                    <NumericInput
                      id={`payment-${method.toLowerCase()}`}
                      min={0}
                      step="0.01"
                      allowDecimals
                      useGrouping={false}
                      emptyValue={0}
                      className="h-8 text-left"
                      value={form.payment_allocations[method]}
                      disabled={!canEditPayment}
                      onValueChange={(value) =>
                        setFormValue('payment_allocations', {
                          ...form.payment_allocations,
                          [method]: value as number,
                        })
                      }
                    />
                  </div>
                ))}

                <div className="space-y-2 text-sm font-medium border-t pt-3">
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <span>Grand Total</span>
                    <span>{money(grandTotal)}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <span>Allocated</span>
                    <span>{money(allocatedPayment)}</span>
                  </div>
                  <div
                    className={`flex justify-between gap-3 font-semibold ${
                      remainingPayment === 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    <span>Remaining</span>
                    <span>{money(remainingPayment)}</span>
                  </div>
                  {controller.errors['payment.allocations'] ? (
                    <p className="pt-1 text-destructive">
                      {controller.errors['payment.allocations']}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
              <span className="text-sm text-muted-foreground">Discount</span>
              <NumericInput
                min={0}
                step="0.01"
                allowDecimals
                useGrouping={false}
                emptyValue={0}
                className="h-8 text-left"
                value={form.discount_amount}
                disabled={!canEditDiscount}
                onValueChange={(value) => setFormValue('discount_amount', value as number)}
              />
            </div>
            {form.fulfillment_method === 'SHIPPING' ? (
              <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
                <span className="text-sm text-muted-foreground">Shipping fee</span>
                <NumericInput
                  min={0}
                  step="0.01"
                  allowDecimals
                  useGrouping={false}
                  emptyValue={0}
                  className="h-8 text-left"
                  value={form.shipping_fee}
                  disabled={!canEditShippingFee}
                  onValueChange={(value) => setFormValue('shipping_fee', value as number)}
                />
              </div>
            ) : null}
            {form.fulfillment_method === 'SHIPPING' ? (
              <div className="rounded-md border  p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Shipping calculation</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Calculate from the selected address and products. You can still edit the fee.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-2 cursor-pointer"
                    onClick={calculateShipping}
                    disabled={
                      isCalculatingShipping ||
                      !form.shipping_address ||
                      !form.postal_code ||
                      !form.country ||
                      !canEditShippingFee
                    }
                  >
                    {isCalculatingShipping ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Calculator className="h-4 w-4" />
                    )}
                    Calculate
                  </Button>
                </div>

                {shippingFeeSource ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border bg-background px-2 py-0.5 font-semibold text-muted-foreground">
                      {shippingFeeSource === 'calculated' ? 'Calculated' : 'Manual override'}
                    </span>
                    {shippingQuote ? (
                      <span className="text-muted-foreground">
                        {shippingQuote.method} · {money(shippingQuote.shipping_fee)}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {shippingQuote?.breakdown?.length ? (
                  <div className="mt-3 space-y-1 border-t pt-2 text-xs text-muted-foreground">
                    {shippingQuote.breakdown.map((line) => (
                      <div key={line.label} className="flex items-center justify-between gap-3">
                        <span>{line.label}</span>
                        <span className="font-medium text-foreground">{money(line.amount)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {shippingQuote?.warnings?.length ? (
                  <p className="mt-2 text-xs text-amber-700">{shippingQuote.warnings[0]}</p>
                ) : null}
              </div>
            ) : null}
            <hr className="my-6 bg-muted-foreground" />
            <div className="rounded-md border bg-background p-4">
              <div className="space-y-2">
                <SummaryLine label="Items subtotal" value={money(subtotal)} />
                <SummaryLine label="Shipping fee" value={`+ ${money(shippingFee)}`} />
                <SummaryLine
                  label="Discount"
                  value={discountAmount > 0 ? `- ${money(discountAmount)}` : money(0)}
                />
                {showVat ? <SummaryLine label="VAT included" value={money(vatAmount)} /> : null}
              </div>
              <div className="mt-3 flex items-center justify-between border-t pt-3">
                <span className="text-sm font-semibold">Grand total</span>
                <div className="flex items-center gap-2">
                  {hasDiscount ? (
                    <span className="text-sm font-medium text-muted-foreground line-through">
                      {money(totalBeforeDiscount)}
                    </span>
                  ) : null}
                  <span className="text-base font-semibold">{money(grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
