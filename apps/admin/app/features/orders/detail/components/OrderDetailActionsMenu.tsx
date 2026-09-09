'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { OrderPermanentDeleteConfirmContent } from '@/app/features/orders/components/OrderPermanentDeleteConfirmContent';
import type { OrderStatus } from '@repo/shared';
import { useDropdown } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import {
  Ban,
  FileText,
  Loader2,
  Mail,
  MoreHorizontal,
  Printer,
  RotateCcw,
  Trash2,
  Undo2,
  PencilLine,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { OrderInvoiceEmailConfirmContent } from './OrderInvoiceEmailConfirmContent';

interface OrderDetailActionsMenuProps {
  orderCode: string;
  canEditOrder: boolean;
  editBlockedReason?: string;
  invoiceIssued: boolean;
  invoiceNumber: string | null;
  invoiceRecipientEmail?: string;
  invoiceEmailBlockedReason?: string;
  hasQueuedInvoiceEmail: boolean;
  canRefund: boolean;
  createRefundHref: string;
  canCancelOrder: boolean;
  canDeletePermanently: boolean;
  cancellationRestoreStatus?: OrderStatus;
  cancellationRestoreBlockedReason?: string;
  isPrintingInvoice: boolean;
  isSendingConfirmationEmail: boolean;
  isSendingInvoiceEmail: boolean;
  isUpdatingStatus: boolean;
  isDeletingOrder: boolean;
  onPrintInvoice: (format?: 'A4' | 'THERMAL_80') => Promise<void>;
  onSendConfirmationEmail: () => Promise<void>;
  onSendInvoiceEmail: () => Promise<void>;
  onCancelOrder: () => Promise<void> | void;
  onRestoreOrder: (status: OrderStatus) => Promise<void> | void;
  onDeletePermanently: () => Promise<void>;
}

type InvoicePrintFormat = 'A4' | 'THERMAL_80';

export function OrderDetailActionsMenu({
  orderCode,
  canEditOrder,
  editBlockedReason,
  invoiceIssued,
  invoiceNumber,
  invoiceRecipientEmail,
  invoiceEmailBlockedReason,
  hasQueuedInvoiceEmail,
  canRefund,
  createRefundHref,
  canCancelOrder,
  canDeletePermanently,
  cancellationRestoreStatus,
  cancellationRestoreBlockedReason,
  isPrintingInvoice,
  isSendingConfirmationEmail,
  isSendingInvoiceEmail,
  isUpdatingStatus,
  isDeletingOrder,
  onPrintInvoice,
  onSendConfirmationEmail,
  onSendInvoiceEmail,
  onCancelOrder,
  onRestoreOrder,
  onDeletePermanently,
}: OrderDetailActionsMenuProps) {
  const { user } = useAuth();
  const { isOpen, open, close } = useDropdown();
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [printingFormat, setPrintingFormat] = useState<InvoicePrintFormat | null>(null);
  const isBusy =
    isPrintingInvoice ||
    isSendingConfirmationEmail ||
    isSendingInvoiceEmail ||
    isUpdatingStatus ||
    isDeletingOrder;
  const showPermanentDelete = user?.role === 'ADMIN' && canDeletePermanently;

  const handlePrintInvoice = async (format: InvoicePrintFormat = 'A4') => {
    setPrintingFormat(format);
    try {
      await onPrintInvoice(format);
      close();
    } finally {
      setPrintingFormat(null);
    }
  };

  const handleSendConfirmationEmail = async () => {
    await onSendConfirmationEmail();
    close();
  };

  return (
    <>
      <Popover open={isOpen} onOpenChange={(nextOpen) => (nextOpen ? open() : close())}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full gap-2 rounded-full font-semibold sm:w-auto"
            disabled={isUpdatingStatus}
            aria-label="Open order actions"
            aria-busy={isBusy}
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
            More actions
          </Button>
        </PopoverTrigger>

        <PopoverContent align="end" className="z-50 flex w-64 flex-col gap-1 p-2">
          {canEditOrder && !isBusy ? (
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="h-10 w-full justify-start px-3 text-sm"
              onClick={close}
            >
              <Link
                href={`/orders/${encodeURIComponent(orderCode)}/edit`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <PencilLine className="mr-2 h-4 w-4 text-muted-foreground" />
                Edit order
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10 w-full justify-start px-3 text-sm"
              disabled
              title={editBlockedReason || 'Wait for the current action to finish'}
            >
              <PencilLine className="mr-2 h-4 w-4" />
              Edit order
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 w-full justify-start px-3 text-sm"
            disabled={!invoiceIssued || isBusy}
            aria-busy={isPrintingInvoice && printingFormat === 'A4'}
            title={invoiceIssued ? 'Print invoice' : 'Invoice has not been issued'}
            onClick={() => handlePrintInvoice()}
          >
            {isPrintingInvoice && printingFormat === 'A4' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Printer className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {isPrintingInvoice && printingFormat === 'A4'
              ? 'Preparing invoice...'
              : 'Print invoice'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 w-full justify-start px-3 text-sm"
            disabled={!invoiceIssued || isBusy}
            aria-busy={isPrintingInvoice && printingFormat === 'THERMAL_80'}
            onClick={() => handlePrintInvoice('THERMAL_80')}
          >
            {isPrintingInvoice && printingFormat === 'THERMAL_80' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Printer className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {isPrintingInvoice && printingFormat === 'THERMAL_80'
              ? 'Preparing thermal invoice...'
              : 'Print thermal invoice'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 w-full justify-start px-3 text-sm"
            disabled={Boolean(invoiceEmailBlockedReason) || isBusy}
            title={invoiceEmailBlockedReason}
            onClick={() => {
              close();
              setInvoiceDialogOpen(true);
            }}
          >
            {isSendingInvoiceEmail ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {hasQueuedInvoiceEmail ? 'Resend invoice' : 'Send invoice'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 w-full justify-start px-3 text-sm"
            disabled={isBusy}
            aria-busy={isSendingConfirmationEmail}
            onClick={handleSendConfirmationEmail}
          >
            {isSendingConfirmationEmail ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Mail className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {isSendingConfirmationEmail ? 'Sending email...' : 'Resend confirmation email'}
          </Button>

          {canRefund && !isBusy ? (
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="h-10 w-full justify-start px-3 text-sm"
              onClick={close}
            >
              <Link href={createRefundHref}>
                <RotateCcw className="mr-2 h-4 w-4 text-muted-foreground" />
                Refund order
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10 w-full justify-start px-3 text-sm"
              disabled
              title={
                isBusy
                  ? 'Wait for the current action to finish'
                  : 'Refund is available only for paid Confirmed, Processing, or Cancelled orders'
              }
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Refund order
            </Button>
          )}

          {canCancelOrder ? (
            <>
              <div className="my-1 h-px bg-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start px-3 text-sm text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                disabled={isBusy}
                onClick={() => {
                  close();
                  setCancelDialogOpen(true);
                }}
              >
                <Ban className="mr-2 h-4 w-4" />
                Cancel order
              </Button>
            </>
          ) : cancellationRestoreBlockedReason ? (
            <>
              <div className="my-1 h-px bg-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start px-3 text-sm"
                disabled
                title={cancellationRestoreBlockedReason}
              >
                <Undo2 className="mr-2 h-4 w-4" />
                Undo cancellation
              </Button>
            </>
          ) : null}

          {cancellationRestoreStatus ? (
            <>
              <div className="my-1 h-px bg-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start px-3 text-sm text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                disabled={isBusy}
                onClick={() => {
                  close();
                  setRestoreDialogOpen(true);
                }}
              >
                <Undo2 className="mr-2 h-4 w-4" />
                Undo cancellation
              </Button>
            </>
          ) : null}

          {showPermanentDelete ? (
            <>
              <div className="my-1 h-px bg-border" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 w-full justify-start px-3 text-sm text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                disabled={isBusy}
                onClick={() => {
                  close();
                  setDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete permanently
              </Button>
            </>
          ) : null}
        </PopoverContent>
      </Popover>

      {invoiceNumber && invoiceRecipientEmail ? (
        <ConfirmDialog
          open={invoiceDialogOpen}
          onOpenChange={setInvoiceDialogOpen}
          contentClassName="max-w-xl md:max-w-2xl"
          title={hasQueuedInvoiceEmail ? 'Resend invoice?' : 'Send invoice?'}
          description={
            <OrderInvoiceEmailConfirmContent
              invoiceNumber={invoiceNumber}
              recipientEmail={invoiceRecipientEmail}
              isResend={hasQueuedInvoiceEmail}
            />
          }
          confirmText={hasQueuedInvoiceEmail ? 'Resend Invoice' : 'Send Invoice'}
          cancelText="Cancel"
          variant="default"
          onConfirm={onSendInvoiceEmail}
        />
      ) : null}

      <ConfirmDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        title="Cancel order?"
        description="This will cancel the order. Use this only when the order should no longer be fulfilled."
        confirmText="Cancel order"
        cancelText="Keep order"
        variant="destructive"
        onConfirm={onCancelOrder}
      />

      {cancellationRestoreStatus ? (
        <ConfirmDialog
          open={restoreDialogOpen}
          onOpenChange={setRestoreDialogOpen}
          title="Undo order cancellation?"
          description={`This will restore the order to ${cancellationRestoreStatus.toLowerCase()}. Payment and refund information will not be changed.`}
          confirmText="Undo cancellation"
          cancelText="Keep cancelled"
          variant="default"
          onConfirm={() => onRestoreOrder(cancellationRestoreStatus)}
        />
      ) : null}

      {showPermanentDelete ? (
        <ConfirmDialog
          open={deleteDialogOpen}
          confirmClassName="bg-red-500 text-white hover:bg-red-500 "
          onOpenChange={setDeleteDialogOpen}
          contentClassName="md:max-w-2xl max-w-lg"
          title="Delete order permanently?"
          description={<OrderPermanentDeleteConfirmContent orderCode={orderCode} />}
          confirmText={isDeletingOrder ? 'Deleting...' : 'Delete permanently'}
          cancelText="Keep order"
          variant="destructive"
          isConfirming={isDeletingOrder}
          onConfirm={onDeletePermanently}
        />
      ) : null}
    </>
  );
}
