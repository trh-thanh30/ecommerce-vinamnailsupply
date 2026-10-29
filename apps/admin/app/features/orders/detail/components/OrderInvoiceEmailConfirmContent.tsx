import { FileText, Mail } from 'lucide-react';

export function OrderInvoiceEmailConfirmContent({
  invoiceNumber,
  recipientEmail,
  isResend,
}: {
  invoiceNumber: string;
  recipientEmail: string;
  isResend: boolean;
}) {
  return (
    <>
      <span className="block">
        {isResend
          ? 'This will queue another copy of the issued invoice.'
          : 'This will queue the issued invoice for the customer.'}
      </span>
      <span className="mt-4 grid gap-3 rounded-xl border bg-surface-subtle p-4 text-left sm:grid-cols-2">
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <FileText className="h-3.5 w-3.5" /> Invoice
          </span>
          <span className="mt-1 block wrap-break-word font-semibold text-foreground">
            {invoiceNumber}
          </span>
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Mail className="h-3.5 w-3.5" /> Recipient
          </span>
          <span className="mt-1 block break-all font-semibold text-foreground">
            {recipientEmail}
          </span>
        </span>
      </span>
      <span className="mt-3 block text-xs text-amber-700">
        Confirm that the Invoice Number and recipient email are correct before continuing.
      </span>
    </>
  );
}
