'use client';

import {
  useSendOrderConfirmationEmail,
  useSendOrderInvoiceEmail,
  useCreateAdminOrderPaymentLink,
  useUpdateOrderPayment,
  useUpdateOrderStatus,
} from '@/app/features/orders/hooks/useOrders';
import {
  ApiError,
  usePrintInvoice,
  useToast,
  type Order,
  type OrderStatus,
  type Payment,
  type PaymentStatus,
} from '@repo/shared';
import { useState } from 'react';

export function useOrderDetailActions({
  orderCode,
  order,
  latestPayment,
}: {
  orderCode: string;
  order?: Order;
  latestPayment?: Payment;
}) {
  const { isPrintingInvoice, printInvoice } = usePrintInvoice();
  const updateStatus = useUpdateOrderStatus();
  const updatePayment = useUpdateOrderPayment();
  const createPaymentLink = useCreateAdminOrderPaymentLink();
  const sendConfirmationEmail = useSendOrderConfirmationEmail();
  const sendInvoiceEmail = useSendOrderInvoiceEmail();
  const { success: toastSuccess, error: toastError } = useToast();
  const [confirmPaymentOpen, setConfirmPaymentOpen] = useState(false);

  const handlePrintInvoice = async () => {
    if (!order) return;

    await printInvoice({ orderCode: order.order_code, scope: 'admin' });
  };

  const handleStatusChange = async (newStatus: OrderStatus) => {
    try {
      await updateStatus.mutateAsync({ order_code: orderCode, status: newStatus });
      toastSuccess('Order status updated successfully');
    } catch {
      toastError('Failed to update order status');
    }
  };

  const handlePaymentStatusChange = async (paymentStatus: PaymentStatus) => {
    try {
      await updatePayment.mutateAsync({
        order_code: orderCode,
        payload: {
          payment_status: paymentStatus,
          payment_method: latestPayment?.payment_method || 'CASH_ON_DELIVERY',
          transaction_id: latestPayment?.transaction_id || null,
          paid_at: paymentStatus === 'PAID' ? new Date().toISOString() : null,
        },
      });
      toastSuccess('Payment status updated successfully');
    } catch {
      toastError('Failed to update payment status');
    }
  };

  const handleMarkAsShipping = async () => {
    const nextStatus = order?.fulfillment_method === 'PICKUP' ? 'DELIVERED' : 'SHIPPING';
    try {
      await updateStatus.mutateAsync({ order_code: orderCode, status: nextStatus });
      toastSuccess(
        nextStatus === 'DELIVERED' ? 'Pickup order completed' : 'Order moved to Shipping',
      );
    } catch {
      toastError(
        nextStatus === 'DELIVERED'
          ? 'Failed to complete pickup'
          : 'Failed to move order to Shipping',
      );
    }
  };

  const handleSendConfirmationEmail = async () => {
    try {
      await sendConfirmationEmail.mutateAsync(orderCode);
      toastSuccess('Order confirmation email queued successfully');
    } catch {
      toastError('Failed to send order confirmation email');
    }
  };

  const handleSendInvoiceEmail = async () => {
    try {
      await sendInvoiceEmail.mutateAsync(orderCode);
      toastSuccess('Invoice email queued successfully');
    } catch (error) {
      toastError(error instanceof ApiError ? error.message : 'Failed to send invoice email');
    }
  };

  const handleCreatePaymentLink = async () => {
    try {
      const paymentLink = await createPaymentLink.mutateAsync(orderCode);
      if (paymentLink.payment_link_url && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(paymentLink.payment_link_url);
          toastSuccess('Stripe payment link copied');
          return;
        } catch {
          toastSuccess('Stripe payment link generated');
          return;
        }
      }
      toastSuccess('Stripe payment link generated');
    } catch {
      toastError('Failed to create Stripe payment link');
    }
  };

  const handleCopyPaymentLink = async (paymentLinkUrl: string) => {
    try {
      await navigator.clipboard.writeText(paymentLinkUrl);
      toastSuccess('Stripe payment link copied');
    } catch {
      toastError('Failed to copy Stripe payment link');
    }
  };

  return {
    confirmPaymentOpen,
    setConfirmPaymentOpen,
    isPrintingInvoice,
    isUpdatingStatus: updateStatus.isPending,
    isUpdatingPayment: updatePayment.isPending,
    isCreatingPaymentLink: createPaymentLink.isPending,
    isSendingConfirmationEmail: sendConfirmationEmail.isPending,
    isSendingInvoiceEmail: sendInvoiceEmail.isPending,
    handlePrintInvoice,
    handleStatusChange,
    handlePaymentStatusChange,
    handleCreatePaymentLink,
    handleCopyPaymentLink,
    handleMarkAsShipping,
    handleSendConfirmationEmail,
    handleSendInvoiceEmail,
  };
}
