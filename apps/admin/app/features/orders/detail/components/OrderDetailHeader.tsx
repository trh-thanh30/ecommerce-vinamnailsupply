import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { EditInvoiceNumberDialog } from '@/app/features/orders/components/EditInvoiceNumberDialog';
import { OrderStatusBadge } from '@/app/features/orders/components/OrderStatusBadge';
import { PaymentStatusBadge } from '@/app/features/orders/components/PaymentMeta';
import {
  formatDate,
  resolveInvoiceNumber,
  resolveOrderDisplayNumber,
  type Order,
  type OrderStatus,
  type PaymentSummary,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { ArrowLeft, Calendar, CheckCircle2, Loader2, Truck } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { OrderStatusAction } from '../types';
import { OrderFulfillmentConfirmContent } from './OrderFulfillmentConfirmContent';

export function OrderDetailHeader({
  order,
  nextStatusAction,
  canRunNextStatusAction,
  readinessWarnings,
  paymentSummary,
  isUpdatingStatus,
  onStatusChange,
  actionsMenu,
}: {
  order: Order;
  nextStatusAction?: OrderStatusAction;
  canRunNextStatusAction: boolean;
  readinessWarnings: string[];
  paymentSummary: PaymentSummary;
  isUpdatingStatus: boolean;
  onStatusChange: (status: OrderStatus) => void;
  actionsMenu: ReactNode;
}) {
  const { user } = useAuth();
  const displayNumber = resolveOrderDisplayNumber(order);
  const isFulfillmentAction =
    nextStatusAction?.status === 'SHIPPING' ||
    (order.fulfillment_method === 'PICKUP' && nextStatusAction?.status === 'DELIVERED');

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
        >
          <Link href="/orders">
            <ArrowLeft className="h-4 w-4" />
            Back to orders
          </Link>
        </Button>
        <div className="w-full min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <h1 className="truncate text-2xl font-semibold uppercase tracking-tighter sm:text-3xl">
              Order #{displayNumber}
            </h1>
            <dl className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <div className="flex flex-col gap-1">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Order status
                </dt>
                <dd>
                  <OrderStatusBadge status={order.status} className="h-6 px-3" />
                </dd>
              </div>
              <div className="flex flex-col gap-1 border-l pl-4">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Payment status
                </dt>
                <dd>
                  <PaymentStatusBadge status={paymentSummary.status} className="h-6 px-3" />
                </dd>
              </div>
              {order.refund_status && order.refund_status !== 'NONE' ? (
                <div className="flex flex-col gap-1 border-l pl-4">
                  <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Refund status
                  </dt>
                  <dd>
                    <span className="inline-flex h-6 w-fit items-center whitespace-nowrap rounded-full bg-emerald-50 px-3 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      {order.refund_status.replaceAll('_', ' ')}
                    </span>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
          <p className="mt-1 flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            Placed on {formatDate(order.created_at, { showTime: true })}
          </p>
          <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <span>
              Invoice number:{' '}
              <span className="font-semibold text-foreground">
                {resolveInvoiceNumber(order.invoice_number)}
              </span>
            </span>
            {user?.role === 'ADMIN' ? (
              <EditInvoiceNumberDialog order={order} paymentStatus={paymentSummary.status} />
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {nextStatusAction ? (
          <ConfirmDialog
            contentClassName="max-w-xl md:max-w-2xl"
            title={`${nextStatusAction.label}?`}
            description={
              isFulfillmentAction ? (
                <OrderFulfillmentConfirmContent
                  description={nextStatusAction.description}
                  warningIssues={readinessWarnings}
                />
              ) : (
                nextStatusAction.description
              )
            }
            confirmText={
              readinessWarnings.length > 0
                ? `${nextStatusAction.label} anyway`
                : nextStatusAction.label
            }
            cancelText="Cancel"
            variant="default"
            onConfirm={() => onStatusChange(nextStatusAction.status)}
            trigger={
              <Button
                size="lg"
                className="w-full gap-2 rounded-full font-semibold sm:w-auto"
                disabled={!canRunNextStatusAction || isUpdatingStatus}
              >
                {isUpdatingStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : nextStatusAction.status === 'SHIPPING' ? (
                  <Truck className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {nextStatusAction.label}
              </Button>
            }
          />
        ) : null}
        {actionsMenu}
      </div>
    </div>
  );
}
