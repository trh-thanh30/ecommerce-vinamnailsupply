'use client';

import { ConfirmPaymentDialog } from '@/app/features/orders/components/ConfirmPaymentDialog';
import { OrderProgressStepper } from '@/app/features/orders/components/OrderProgressStepper';
import { OrderActionWarning } from '@/app/features/orders/detail/components/OrderActionWarning';
import { OrderActivityTimeline } from '@/app/features/orders/detail/components/OrderActivityTimeline';
import { OrderCustomerCard } from '@/app/features/orders/detail/components/OrderCustomerCard';
import { OrderDetailActionsMenu } from '@/app/features/orders/detail/components/OrderDetailActionsMenu';
import { OrderDetailHeader } from '@/app/features/orders/detail/components/OrderDetailHeader';
import { OrderDetailLoading } from '@/app/features/orders/detail/components/OrderDetailLoading';
import { OrderDetailNotFound } from '@/app/features/orders/detail/components/OrderDetailNotFound';
import { OrderItemsCard } from '@/app/features/orders/detail/components/OrderItemsCard';
import { OrderPaymentCard } from '@/app/features/orders/detail/components/OrderPaymentCard';
import { OrderReadinessCard } from '@/app/features/orders/detail/components/OrderReadinessCard';
import { OrderRefundHistoryCard } from '@/app/features/orders/detail/components/OrderRefundHistoryCard';
import { getNextStatusAction } from '@/app/features/orders/detail/constants';
import { useOrderDetailActions } from '@/app/features/orders/detail/use-order-detail-actions';
import { useOrderDetailState } from '@/app/features/orders/detail/use-order-detail-state';
import { isInvoiceIssued } from '@repo/shared';

interface OrderDetailViewProps {
  order_code: string;
}

export function OrderDetailView({ order_code }: OrderDetailViewProps) {
  const state = useOrderDetailState(order_code);
  const actions = useOrderDetailActions({
    orderCode: order_code,
    order: state.order || undefined,
    latestPayment: state.latestPayment,
  });

  if (state.isLoading) {
    return <OrderDetailLoading />;
  }

  if (!state.order) {
    return <OrderDetailNotFound />;
  }

  const order = state.order;
  const isPickup = order.fulfillment_method === 'PICKUP';
  const nextStatusAction = getNextStatusAction(order.status, isPickup ? 'PICKUP' : 'SHIPPING');
  const requiresFulfillmentReadiness =
    nextStatusAction?.status === 'SHIPPING' ||
    (isPickup && nextStatusAction?.status === 'DELIVERED');
  const canRunNextStatusAction =
    Boolean(nextStatusAction) &&
    state.canChangeFulfillment &&
    (!requiresFulfillmentReadiness || state.canMoveToShipping);
  const nextStatusActionIssues = [
    nextStatusAction &&
      !state.canChangeFulfillment &&
      'This order cannot change fulfillment status.',
    requiresFulfillmentReadiness && state.readinessIssues[0],
  ].filter(Boolean) as string[];

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-3 sm:space-y-5 sm:px-4">
      <ConfirmPaymentDialog
        orderCode={order_code}
        remainingAmount={state.paymentSummary.remainingAmount}
        open={actions.confirmPaymentOpen}
        onOpenChange={actions.setConfirmPaymentOpen}
      />

      <OrderDetailHeader
        order={order}
        nextStatusAction={nextStatusAction}
        canRunNextStatusAction={canRunNextStatusAction}
        readinessWarnings={requiresFulfillmentReadiness ? state.overrideReadinessIssues : []}
        paymentSummary={state.paymentSummary}
        isUpdatingStatus={actions.isUpdatingStatus}
        onStatusChange={actions.handleStatusChange}
        actionsMenu={
          <OrderDetailActionsMenu
            orderCode={order.order_code}
            canEditOrder={order.status !== 'CANCELLED'}
            editBlockedReason={
              order.status === 'CANCELLED'
                ? 'Undo cancellation before editing this order.'
                : undefined
            }
            invoiceIssued={isInvoiceIssued(order)}
            invoiceNumber={order.invoice_number}
            invoiceRecipientEmail={state.invoiceRecipientEmail}
            invoiceEmailBlockedReason={state.invoiceEmailBlockedReason}
            hasQueuedInvoiceEmail={state.hasQueuedInvoiceEmail}
            canRefund={state.canRefund}
            createRefundHref={state.createRefundHref}
            canCancelOrder={state.canCancelOrder}
            canDeletePermanently={state.canDeletePermanently}
            cancellationRestoreStatus={state.cancellationRestoreStatus}
            cancellationRestoreBlockedReason={state.cancellationRestoreBlockedReason}
            isPrintingInvoice={actions.isPrintingInvoice}
            isSendingConfirmationEmail={actions.isSendingConfirmationEmail}
            isSendingInvoiceEmail={actions.isSendingInvoiceEmail}
            isUpdatingStatus={actions.isUpdatingStatus}
            isDeletingOrder={actions.isDeletingOrder}
            onPrintInvoice={actions.handlePrintInvoice}
            onSendConfirmationEmail={actions.handleSendConfirmationEmail}
            onSendInvoiceEmail={actions.handleSendInvoiceEmail}
            onCancelOrder={() => actions.handleStatusChange('CANCELLED')}
            onRestoreOrder={actions.handleStatusChange}
            onDeletePermanently={actions.handleDeletePermanently}
          />
        }
      />

      <OrderActionWarning
        nextStatusAction={nextStatusAction}
        canRunNextStatusAction={canRunNextStatusAction}
        issues={nextStatusActionIssues}
      />

      <OrderProgressStepper
        status={order.status}
        fulfillmentMethod={isPickup ? 'PICKUP' : 'SHIPPING'}
        createdAt={String(order.created_at)}
        confirmedAt={order.confirmed_at ? String(order.confirmed_at) : null}
        shippedAt={order.shipped_at ? String(order.shipped_at) : null}
        deliveredAt={order.delivered_at ? String(order.delivered_at) : null}
        updatedAt={order.updated_at ? String(order.updated_at) : null}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-4 lg:space-y-5">
          <OrderItemsCard items={order.items || []} />

          <OrderPaymentCard
            order={order}
            paymentSummary={state.paymentSummary}
            vatAmount={state.vatAmount}
            showVat={state.showVat}
            vatLabel={state.vatLabel}
            canConfirmPayment={state.canConfirmPayment}
            canConfirmStripePayment={state.canConfirmStripePayment}
            canMarkPaymentPending={state.canMarkPaymentPending}
            canMarkPaymentFailed={state.canMarkPaymentFailed}
            isUpdatingPayment={actions.isUpdatingPayment}
            isCreatingPaymentLink={actions.isCreatingPaymentLink}
            onOpenConfirmPayment={() => actions.setConfirmPaymentOpen(true)}
            onPaymentStatusChange={actions.handlePaymentStatusChange}
            onCreatePaymentLink={actions.handleCreatePaymentLink}
            onCopyPaymentLink={actions.handleCopyPaymentLink}
          />
          <OrderActivityTimeline activities={state.activities} />
        </div>

        <div className="min-w-0 space-y-4 lg:space-y-5">
          <OrderCustomerCard
            order={order}
            customerEmail={state.customerEmail}
            paymentSummary={state.paymentSummary}
          />

          <OrderReadinessCard readinessIssues={state.readinessIssues} isPickup={isPickup} />
          <OrderRefundHistoryCard refunds={state.refunds} />
        </div>
      </div>
    </div>
  );
}
