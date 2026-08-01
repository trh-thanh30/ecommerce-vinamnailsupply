import { ShippingSettingFormView } from '@/app/views';

export default async function EditShippingSettingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ShippingSettingFormView settingId={id} />;
}
