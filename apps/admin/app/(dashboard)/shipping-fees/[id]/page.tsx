import { ShippingFeeFormView } from '@/app/views';

export default async function EditShippingFeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ShippingFeeFormView feeId={id} mode="edit" />;
}
