import { ShippingFeeFormView } from '@/app/views';

export default function EditShippingFeePage({ params }: { params: { id: string } }) {
  return <ShippingFeeFormView feeId={params.id} mode="edit" />;
}
