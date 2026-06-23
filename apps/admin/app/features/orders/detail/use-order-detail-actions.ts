'use client';

import {
  useSendOrderConfirmationEmail,
  useUpdateOrderPayment,
  useUpdateOrderStatus,
} from '@/app/features/orders/hooks/useOrders';
import {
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
  const sendConfirmationEmail = useSendOrderConfirmationEmail();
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

  return {
    confirmPaymentOpen,
    setConfirmPaymentOpen,
    isPrintingInvoice,
    isUpdatingStatus: updateStatus.isPending,
    isUpdatingPayment: updatePayment.isPending,
    isSendingConfirmationEmail: sendConfirmationEmail.isPending,
    handlePrintInvoice,
    handleStatusChange,
    handlePaymentStatusChange,
    handleMarkAsShipping,
    handleSendConfirmationEmail,
  };
}
