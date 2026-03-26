import { ShippingFeeFormView } from '@/app/views';

export default async function EditShippingFeePage({ params }: { params: { id: string } }) {
  const { id } = await params;
  return <ShippingFeeFormView feeId={id} mode="edit" />;
}
