import { EditAdminOrderEditor } from '@/app/features/orders/admin-editor/components/EditAdminOrderEditor';

export default async function EditOrderPage({
  params,
}: {
  params: Promise<{ order_code: string }>;
}) {
  const { order_code } = await params;

  return <EditAdminOrderEditor orderCode={order_code} />;
}
