'use client';

import { useUpdateInvoiceNumber } from '@/app/features/orders/hooks/useOrders';
import { ApiError, useToast, type Order, type PaymentSummaryStatus } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { AlertTriangle, Loader2, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

export function EditInvoiceNumberDialog({
  order,
  paymentStatus,
}: {
  order: Order;
  paymentStatus?: PaymentSummaryStatus;
}) {
  const currentInvoiceNumber = order.invoice_number?.trim() ?? '';
  const normalizedOrderCode = order.order_code.trim().toUpperCase();
  const expectedInvoicePrefix = normalizedOrderCode.startsWith('VNT')
    ? 'VNT'
    : normalizedOrderCode.startsWith('INV')
      ? 'INV'
      : 'ORD';
  const isIssuing = !currentInvoiceNumber;
  const issueBlockedReason =
    order.status === 'CANCELLED'
      ? 'A new invoice number cannot be issued for a cancelled order'
      : paymentStatus === 'FAILED'
        ? 'A new invoice number cannot be issued after payment has failed'
        : undefined;
  const [open, setOpen] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState(currentInvoiceNumber);
  const updateInvoiceNumber = useUpdateInvoiceNumber();
  const { success: toastSuccess, error: toastError } = useToast();

  useEffect(() => {
    if (open) {
      setInvoiceNumber(currentInvoiceNumber);
    }
  }, [open, currentInvoiceNumber]);

  const normalizedNumber = invoiceNumber.trim().toUpperCase();
  const hasExpectedPrefix = normalizedNumber.startsWith(expectedInvoicePrefix);
  const canSubmit =
    normalizedNumber.length > 0 && normalizedNumber !== currentInvoiceNumber && hasExpectedPrefix;

  const handleSubmit = async () => {
    try {
      await updateInvoiceNumber.mutateAsync({
        order_code: order.order_code,
        payload: {
          invoice_number: normalizedNumber,
        },
      });
      toastSuccess(isIssuing ? 'Invoice number issued successfully' : 'Invoice number updated');
      setOpen(false);
    } catch (error) {
      toastError(error instanceof ApiError ? error.message : 'Failed to update invoice number');
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 rounded-full px-2.5 cursor-pointer"
          disabled={isIssuing && Boolean(issueBlockedReason)}
          title={issueBlockedReason}
        >
          <Pencil className="h-3.5 w-3.5" />
          {isIssuing ? 'Issue' : 'Edit'}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isIssuing ? 'Issue invoice number' : 'Edit invoice number'}</DialogTitle>
          <DialogDescription>
            Order #{order.order_code} keeps its original order code. Invoice documents will use the
            number below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          <label htmlFor="invoice-number" className="text-sm font-medium">
            Invoice number
          </label>
          <Input
            id="invoice-number"
            value={invoiceNumber}
            maxLength={50}
            onChange={(event) => setInvoiceNumber(event.target.value.toUpperCase())}
            placeholder={`e.g. ${expectedInvoicePrefix}-2026-00038`}
            disabled={updateInvoiceNumber.isPending}
          />
          <p className="text-xs text-muted-foreground">
            Must start with {expectedInvoicePrefix}. Letters, numbers, hyphens, underscores and
            slashes only.
          </p>
          {normalizedNumber && !hasExpectedPrefix ? (
            <p className="text-xs text-destructive">
              Invoice number must start with {expectedInvoicePrefix} to match order #
              {order.order_code}.
            </p>
          ) : null}
          {isIssuing ? (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                This invoice number will be permanently issued and cannot be reused, even if payment
                later fails or the order is cancelled.
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={updateInvoiceNumber.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || updateInvoiceNumber.isPending}>
            {updateInvoiceNumber.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            {isIssuing ? 'Issue invoice permanently' : 'Update invoice number'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
