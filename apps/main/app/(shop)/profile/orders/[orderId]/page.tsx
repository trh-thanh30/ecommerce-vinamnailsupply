import { OrderDetailPageView } from '@/app/views/profile/OrderDetailPageView';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Order Details | Store',
  description: 'View order status, items, shipping, and payment details',
};

interface OrderDetailsPageProps {
  params: Promise<{
    orderId: string;
  }>;
}

export default async function OrderDetailsPage({ params }: OrderDetailsPageProps) {
  const { orderId } = await params;

  return <OrderDetailPageView orderCode={orderId} />;
}
