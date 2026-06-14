import type { AdminOrderCreateFormController } from '@/app/features/orders/admin-create/use-admin-order-create-form';
import { Button } from '@repo/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';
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
      <Button
        className="gap-2 px-6 cursor-pointer"
        size={'lg'}
        disabled={controller.isSubmitting}
        onClick={controller.submit}
      >
        {controller.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Create Order
      </Button>
    </div>
  );
}
