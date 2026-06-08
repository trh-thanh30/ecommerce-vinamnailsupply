import type { ManualOrderFormController } from '@/app/features/manual-orders/hooks/use-manual-order-form';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { ArrowLeft, FileCheck2, Loader2, Printer } from 'lucide-react';
import Link from 'next/link';
import { ManualOrderStatusBadge } from './ManualOrderStatusBadge';

export function ManualOrderHeader({ controller }: { controller: ManualOrderFormController }) {
  const {
    mode,
    existing,
    form,
    isPrintingInvoice,
    isSubmitting,
    isVoid,
    print,
    submit,
    voidOrder,
    save,
  } = controller;

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-3">
        <Link href="/manual-orders">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {mode === 'create' ? 'Create Manual Order' : existing?.manual_order_code}
            </h1>
            {existing ? <ManualOrderStatusBadge status={existing.status} /> : null}
          </div>
          {mode === 'edit' ? (
            <p className="text-sm text-muted-foreground">{form.invoice_number}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {mode === 'edit' && existing?.status !== 'VOID' ? (
          <Button variant="outline" className="gap-2" disabled={isPrintingInvoice} onClick={print}>
            {isPrintingInvoice ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Printer className="h-4 w-4" />
            )}
            Export Invoice
          </Button>
        ) : null}
        {mode === 'edit' && existing?.status === 'DRAFT' ? (
          <Button variant="outline" className="gap-2" disabled={isSubmitting} onClick={submit}>
            <FileCheck2 className="h-4 w-4" />
            Submit
          </Button>
        ) : null}
        {mode === 'edit' && existing?.status !== 'VOID' ? (
          <ConfirmDialog
            title="Void manual order"
            description="This manual order will stay visible but cannot be edited."
            onConfirm={voidOrder}
            trigger={
              <Button variant="destructive" disabled={isSubmitting}>
                Void
              </Button>
            }
          />
        ) : null}
        <Button className="gap-2 cursor-pointer" disabled={isSubmitting || isVoid} onClick={save}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save Manual Order
        </Button>
      </div>
    </div>
  );
}
