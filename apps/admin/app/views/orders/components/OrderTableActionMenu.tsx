'use client';

import { OrderInvoiceEmailConfirmContent } from '@/app/features/orders/detail/components/OrderInvoiceEmailConfirmContent';
import {
  hasActiveCurrentInvoiceEmail,
  hasQueuedCurrentInvoiceEmail,
  resolveInvoiceRecipientEmail,
} from '@/app/features/orders/detail/utils';
import { useSendOrderInvoiceEmail } from '@/app/features/orders/hooks/useOrders';
import { ApiError, type Order, useDropdown, usePrintInvoice, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Eye, FileText, Loader2, MoreHorizontal, Printer } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export function OrderTableActionMenu({ order }: { order: Order }) {
  const { isOpen, open, close } = useDropdown();
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const { isPrintingInvoice, printInvoice } = usePrintInvoice();
  const sendInvoiceEmail = useSendOrderInvoiceEmail();
  const toast = useToast();
  const invoiceNumber = order.invoice_number?.trim() || null;
  const recipientEmail = resolveInvoiceRecipientEmail(order);
  const hasQueuedInvoiceEmail = hasQueuedCurrentInvoiceEmail(order);
  const hasActiveInvoiceEmail = hasActiveCurrentInvoiceEmail(order);
  const invoiceEmailBlockedReason = !invoiceNumber
    ? 'Invoice has not been issued.'
    : !recipientEmail
      ? 'Customer email is missing or invalid.'
      : hasActiveInvoiceEmail
        ? 'Invoice email is already queued.'
        : undefined;
  const isBusy = isPrintingInvoice || sendInvoiceEmail.isPending;

  const handlePrintInvoice = async () => {
    if (!invoiceNumber) return;

    await printInvoice({
      orderCode: order.order_code,
      invoiceNumber,
      scope: 'admin',
    });
    close();
  };

  const handleSendInvoiceEmail = async () => {
    try {
      await sendInvoiceEmail.mutateAsync(order.order_code);
      toast.success('Invoice email queued successfully');
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'Failed to send invoice email');
    }
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={(nextOpen) => (nextOpen ? open() : close())}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full"
            aria-label={`Open actions for order ${order.order_code}`}
            title="Order actions"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent align="end" className="z-50 flex w-52 flex-col gap-1 p-2">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-9 w-full justify-start px-2 text-xs"
            onClick={close}
          >
            <Link href={`/orders/${order.order_code}`}>
              <Eye className="mr-2 h-4 w-4 text-muted-foreground" />
              View details
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-start px-2 text-xs"
            disabled={!invoiceNumber || isBusy}
            aria-busy={isPrintingInvoice}
            title={invoiceNumber ? 'Print invoice' : 'Invoice has not been issued'}
            onClick={handlePrintInvoice}
          >
            {isPrintingInvoice ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Printer className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {isPrintingInvoice ? 'Preparing invoice...' : 'Print invoice'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 w-full justify-start px-2 text-xs"
            disabled={Boolean(invoiceEmailBlockedReason) || isBusy}
            title={invoiceEmailBlockedReason}
            onClick={() => {
              close();
              setInvoiceDialogOpen(true);
            }}
          >
            {sendInvoiceEmail.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {hasQueuedInvoiceEmail ? 'Resend invoice' : 'Send invoice'}
          </Button>
        </PopoverContent>
      </Popover>

      {invoiceNumber && recipientEmail ? (
        <ConfirmDialog
          open={invoiceDialogOpen}
          onOpenChange={setInvoiceDialogOpen}
          contentClassName="max-w-xl md:max-w-2xl"
          title={hasQueuedInvoiceEmail ? 'Resend invoice?' : 'Send invoice?'}
          description={
            <OrderInvoiceEmailConfirmContent
              invoiceNumber={invoiceNumber}
              recipientEmail={recipientEmail}
              isResend={hasQueuedInvoiceEmail}
            />
          }
          confirmText={hasQueuedInvoiceEmail ? 'Resend Invoice' : 'Send Invoice'}
          cancelText="Cancel"
          variant="default"
          onConfirm={handleSendInvoiceEmail}
        />
      ) : null}
    </>
  );
}
