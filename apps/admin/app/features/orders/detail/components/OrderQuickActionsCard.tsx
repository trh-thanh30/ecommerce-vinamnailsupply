import { Button } from '@repo/ui/button';
import { Card, CardContent } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { CheckCircle2, FileText, Loader2, Mail, RotateCcw, Truck } from 'lucide-react';
import Link from 'next/link';
import { OrderFulfillmentConfirmContent } from './OrderFulfillmentConfirmContent';
import { OrderInvoiceEmailConfirmContent } from './OrderInvoiceEmailConfirmContent';

export function OrderQuickActionsCard({
  readinessIssues,
  canMoveToShipping,
  readinessWarnings,
  isUpdatingStatus,
  isSendingConfirmationEmail,
  isSendingInvoiceEmail,
  invoiceNumber,
  invoiceRecipientEmail,
  invoiceEmailBlockedReason,
  hasQueuedInvoiceEmail,
  canRefund,
  createRefundHref,
  onMarkAsShipping,
  onSendConfirmationEmail,
  onSendInvoiceEmail,
  isPickup,
}: {
  readinessIssues: string[];
  canMoveToShipping: boolean;
  readinessWarnings: string[];
  isUpdatingStatus: boolean;
  isSendingConfirmationEmail: boolean;
  isSendingInvoiceEmail: boolean;
  invoiceNumber: string | null;
  invoiceRecipientEmail?: string;
  invoiceEmailBlockedReason?: string;
  hasQueuedInvoiceEmail: boolean;
  canRefund: boolean;
  createRefundHref: string;
  onMarkAsShipping: () => void;
  onSendConfirmationEmail: () => void;
  onSendInvoiceEmail: () => void;
  isPickup: boolean;
}) {
  return (
    <Card className="rounded-2xl border-none bg-white shadow-xl">
      <CardContent className="flex flex-col gap-4 p-6">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />
          <span className="text-sm font-semibold uppercase tracking-wider">
            {isPickup ? 'Ready for collection?' : 'Ready to ship?'}
          </span>
        </div>
        <p className="text-xs font-medium text-gray-400">
          {isPickup
            ? 'Verify all items and payment before completing this walk-in order.'
            : 'Verify all items, customer details, and shipping address before moving this order to Shipping.'}
        </p>
        {readinessIssues.length > 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-gray-300">
            <p className="mb-2 font-semibold uppercase tracking-wider text-gray-600">Checklist</p>
            <ul className="space-y-1">
              {readinessIssues.map((issue) => (
                <li key={issue} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                  <span className="text-gray-600">{issue}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-col gap-2 pt-2">
          <ConfirmDialog
            contentClassName="max-w-xl md:max-w-2xl"
            title={isPickup ? 'Complete pickup?' : 'Move order to Shipping?'}
            description={
              <OrderFulfillmentConfirmContent
                description={
                  isPickup
                    ? 'This marks the walk-in order as collected and complete.'
                    : 'This will update the order status to Shipping. Confirm only after checking the items, customer information, and billing address.'
                }
                warningIssues={readinessWarnings}
              />
            }
            confirmText={
              readinessWarnings.length > 0
                ? 'Push to shipping anyway'
                : isPickup
                  ? 'Complete pickup'
                  : 'Confirm Shipping'
            }
            cancelText="Cancel"
            variant="default"
            onConfirm={onMarkAsShipping}
            trigger={
              <Button
                className="h-10 w-full text-xs font-semibold uppercase text-white"
                disabled={!canMoveToShipping || isUpdatingStatus}
              >
                <Truck className="mr-2 h-4 w-4" />
                {isUpdatingStatus
                  ? 'Updating...'
                  : isPickup
                    ? 'Complete pickup'
                    : 'Mark as Shipping'}
              </Button>
            }
          />
          <ConfirmDialog
            contentClassName="max-w-xl md:max-w-2xl"
            title={hasQueuedInvoiceEmail ? 'Resend invoice?' : 'Send invoice?'}
            description={
              <OrderInvoiceEmailConfirmContent
                invoiceNumber={invoiceNumber || 'Not issued'}
                recipientEmail={invoiceRecipientEmail || 'No recipient email'}
                isResend={hasQueuedInvoiceEmail}
              />
            }
            confirmText={hasQueuedInvoiceEmail ? 'Resend Invoice' : 'Send Invoice'}
            cancelText="Cancel"
            variant="default"
            onConfirm={onSendInvoiceEmail}
            trigger={
              <Button
                variant="outline"
                className="h-10 w-full border-sky-200 bg-sky-50 text-xs font-semibold uppercase text-sky-800 hover:bg-sky-100 hover:text-sky-900"
                disabled={Boolean(invoiceEmailBlockedReason) || isSendingInvoiceEmail}
                title={invoiceEmailBlockedReason}
              >
                {isSendingInvoiceEmail ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="mr-2 h-4 w-4" />
                )}
                {isSendingInvoiceEmail
                  ? 'Sending...'
                  : hasQueuedInvoiceEmail
                    ? 'Resend Invoice'
                    : 'Send Invoice'}
              </Button>
            }
          />
          {invoiceEmailBlockedReason ? (
            <p className="px-1 text-[11px] font-medium leading-relaxed text-amber-700">
              {invoiceEmailBlockedReason}
            </p>
          ) : null}
          <Button
            variant="outline"
            className="h-10 w-full bg-gray-50 text-xs font-semibold uppercase text-gray-900"
            onClick={onSendConfirmationEmail}
            disabled={isSendingConfirmationEmail}
          >
            <Mail className="mr-2 h-4 w-4" />
            {isSendingConfirmationEmail ? 'Sending...' : 'Resend Confirmation Email'}
          </Button>
          {canRefund ? (
            <Link href={createRefundHref} className="w-full">
              <Button
                variant="outline"
                className="h-10 w-full border-rose-200 bg-rose-50 text-xs font-semibold uppercase text-rose-700 hover:bg-rose-100 hover:text-rose-800"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Refund
              </Button>
            </Link>
          ) : (
            <Button
              variant="outline"
              className="h-10 w-full border-rose-200 bg-rose-50 text-xs font-semibold uppercase text-rose-700 hover:bg-rose-100 hover:text-rose-800"
              disabled
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Refund
            </Button>
          )}
          {!canRefund ? (
            <p className="pt-1 text-[11px] font-medium leading-relaxed text-gray-400">
              Refund is available only for paid Confirmed or Processing orders.
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
