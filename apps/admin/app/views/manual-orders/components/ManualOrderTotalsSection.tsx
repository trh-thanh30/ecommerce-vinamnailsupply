import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { money } from '@/app/features/manual-orders/utils/manual-order-form.utils';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { Textarea } from '@repo/ui/textarea';
import { RefreshCw } from 'lucide-react';
import { ManualOrderNumberField, ManualOrderSummaryLine } from './ManualOrderFields';

export function ManualOrderTotalsSection({
  controller,
}: {
  controller: ManualOrderFormController;
}) {
  const {
    form,
    items,
    formErrors,
    isVoid,
    computedSubtotal,
    computedVatAmount,
    setFormValue,
    setFormErrors,
    syncTotals,
    recalculateTotals,
  } = controller;

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle className="text-base">Totals</CardTitle>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isVoid}
          onClick={() => recalculateTotals()}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <ManualOrderSummaryLine label="Items subtotal" value={money(computedSubtotal)} />
        <ManualOrderNumberField
          label="Discount"
          value={form.discount_amount}
          disabled={isVoid}
          error={formErrors.discount_amount}
          placeholder="0.00"
          onChange={(value) => {
            setFormErrors((current) => ({ ...current, discount_amount: undefined }));
            syncTotals(items, { discount_amount: value });
          }}
        />
        <ManualOrderNumberField
          label="Shipping"
          value={form.shipping_fee}
          disabled={isVoid}
          error={formErrors.shipping_fee}
          placeholder="0.00"
          onChange={(value) => {
            setFormErrors((current) => ({ ...current, shipping_fee: undefined }));
            syncTotals(items, { shipping_fee: value });
          }}
        />
        <ManualOrderSummaryLine label="VAT" value={money(computedVatAmount)} />
        <ManualOrderSummaryLine label="Grand total" value={money(form.total_amount)} strong />
        <div>
          <Label>Note</Label>
          <Textarea
            className="mt-1"
            value={form.note}
            disabled={isVoid}
            placeholder="Internal note for this manual order"
            onChange={(event) => setFormValue('note', event.target.value)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
