'use client';

import { useUpdateInvoiceNumber } from '@/app/features/orders/hooks/useOrders';
import { ApiError, useToast, type Order } from '@repo/shared';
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
import { Loader2, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';

export function EditInvoiceNumberDialog({ order }: { order: Order }) {
  const currentInvoiceNumber = order.invoice_number?.trim() ?? '';
  const isIssuing = !currentInvoiceNumber;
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
  const canSubmit = normalizedNumber.length > 0 && normalizedNumber !== currentInvoiceNumber;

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
            placeholder="e.g. INV-2026-00038"
            disabled={updateInvoiceNumber.isPending}
          />
          <p className="text-xs text-muted-foreground">
            Letters, numbers, hyphens, underscores and slashes only.
          </p>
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
            {isIssuing ? 'Issue invoice' : 'Update invoice number'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
