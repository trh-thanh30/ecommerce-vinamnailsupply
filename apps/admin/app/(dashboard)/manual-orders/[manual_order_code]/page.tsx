import { ManualOrderFormView } from '@/app/views/manual-orders/ManualOrderFormView';

export default async function ManualOrderPage({
  params,
}: {
  params: Promise<{ manual_order_code: string }>;
}) {
  const { manual_order_code } = await params;
  return <ManualOrderFormView mode="edit" manualOrderCode={manual_order_code} />;
}
