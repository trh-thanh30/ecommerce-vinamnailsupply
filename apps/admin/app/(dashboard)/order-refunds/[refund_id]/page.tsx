import { OrderRefundDetailView } from '@/app/views/orders/OrderRefundDetailView';

export default async function OrderRefundDetailPage({
  params,
}: {
  params: Promise<{ refund_id: string }>;
}) {
  const { refund_id } = await params;

  return <OrderRefundDetailView refund_id={refund_id} />;
}
