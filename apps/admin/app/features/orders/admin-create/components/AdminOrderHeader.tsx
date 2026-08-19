import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Button } from '@repo/ui/button';
import { ArrowLeft, FileSearch, Loader2 } from 'lucide-react';
import Link from 'next/link';

export function AdminOrderHeader({ controller }: { controller: AdminOrderCreateFormController }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/orders">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Create Order</h1>
          <p className="text-sm text-muted-foreground">
            Create a real order for registered or offline customers.
          </p>
        </div>
      </div>
      <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="cursor-pointer gap-2 px-5"
          size="lg"
          disabled={controller.isSubmitting || controller.isPreviewingProForma}
          onClick={controller.previewProFormaInvoice}
          aria-busy={controller.isPreviewingProForma}
          title="Preview the draft Pro forma invoice in a new tab"
        >
          {controller.isPreviewingProForma ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileSearch className="h-4 w-4" />
          )}
          {controller.isPreviewingProForma ? 'Preparing preview…' : 'Preview Pro forma'}
        </Button>
        <Button
          className="cursor-pointer gap-2 px-6"
          size="lg"
          disabled={controller.isSubmitting || controller.isPreviewingProForma}
          onClick={controller.submit}
          aria-busy={controller.isSubmitting}
        >
          {controller.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Create Order
        </Button>
      </div>
    </div>
  );
}
