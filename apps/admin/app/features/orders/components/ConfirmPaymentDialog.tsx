'use client';

import { useUpdateOrderPayment } from '@/app/features/orders/hooks/useOrders';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { BanknoteIcon, Loader2 } from 'lucide-react';

interface ConfirmPaymentDialogProps {
  orderCode: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConfirmPaymentDialog({ orderCode, open, onOpenChange }: ConfirmPaymentDialogProps) {
  const updatePayment = useUpdateOrderPayment();
  const { success: toastSuccess, error: toastError } = useToast();

  const handleConfirm = async () => {
    try {
      await updatePayment.mutateAsync({
        order_code: orderCode,
        payload: {
          payment_status: 'PAID',
          paid_at: new Date().toISOString(),
        },
      });
      toastSuccess('Payment confirmed successfully.');
      onOpenChange(false);
    } catch {
      toastError('Failed to confirm payment. Please try again.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl rounded-2xl">
        <DialogHeader>
          <div className="mb-1">
            <DialogTitle className="text-lg font-semibold">Confirm payment received</DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            Confirm that the customer has paid successfully. The payment status will be updated to{' '}
            <span className="font-semibold text-foreground">Paid</span>.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full cursor-pointer"
            onClick={() => onOpenChange(false)}
            disabled={updatePayment.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-full cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-2"
            onClick={handleConfirm}
            disabled={updatePayment.isPending}
          >
            {updatePayment.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <BanknoteIcon className="h-4 w-4" />
            )}
            {updatePayment.isPending ? 'Confirming...' : 'Receive payment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
