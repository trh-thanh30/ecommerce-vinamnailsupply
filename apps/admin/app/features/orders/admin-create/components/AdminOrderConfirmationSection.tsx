import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { CheckCircle2, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { SummaryLine } from './form-controls';

export function AdminOrderConfirmationSection({
  controller,
}: {
  controller: AdminOrderCreateFormController;
}) {
  const { createdOrder, confirmation, isConfirming, setConfirmationValue, confirmCreatedOrder } =
    controller;

  if (!createdOrder) {
    return null;
  }

  return (
    <Card className="border-primary/30 bg-primary/5">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          Confirm Order
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border bg-background p-3 text-sm">
          <SummaryLine label="Order" value={`#${createdOrder.order_code}`} />
          <SummaryLine label="Total" value={`£${Number(createdOrder.total_amount).toFixed(2)}`} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>Payment status</Label>
            <Select
              value={confirmation.payment_status}
              onValueChange={(value) =>
                setConfirmationValue('payment_status', value as typeof confirmation.payment_status)
              }
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Payment method</Label>
            <Select
              value={confirmation.payment_method}
              onValueChange={(value) =>
                setConfirmationValue('payment_method', value as typeof confirmation.payment_method)
              }
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH_ON_DELIVERY">Cash on Delivery</SelectItem>
                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="STRIPE">Card</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Order status</Label>
            <Select
              value={confirmation.order_status}
              onValueChange={(value) =>
                setConfirmationValue('order_status', value as typeof confirmation.order_status)
              }
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="SHIPPING">Shipping</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Transaction reference</Label>
            <Input
              className="mt-1"
              value={confirmation.transaction_id}
              placeholder="Optional reference"
              onChange={(event) => setConfirmationValue('transaction_id', event.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Link href={`/orders/${createdOrder.order_code}`}>
            <Button type="button" variant="outline" className="w-full sm:w-auto">
              View Detail
            </Button>
          </Link>
          <Button
            type="button"
            className="w-full gap-2 sm:w-auto"
            disabled={isConfirming}
            onClick={confirmCreatedOrder}
          >
            {isConfirming ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Confirm Order
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
