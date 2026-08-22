import { EditAdminOrderEditor } from '@/app/features/orders/admin-editor/components/EditAdminOrderEditor';
import type { Metadata } from 'next';

type EditOrderPageProps = {
  params: Promise<{ order_code: string }>;
};

export async function generateMetadata({ params }: EditOrderPageProps): Promise<Metadata> {
  const { order_code } = await params;

  return { title: `Edit ${order_code}` };
}

export default async function EditOrderPage({ params }: EditOrderPageProps) {
  const { order_code } = await params;

  return <EditAdminOrderEditor orderCode={order_code} />;
}
