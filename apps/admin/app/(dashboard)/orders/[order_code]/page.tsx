import { OrderDetailView } from '@/app/views/orders/OrderDetailView';

export default async function OrderPage({ params }: { params: Promise<{ order_code: string }> }) {
  const { order_code } = await params;
  return <OrderDetailView order_code={order_code} />;
}
