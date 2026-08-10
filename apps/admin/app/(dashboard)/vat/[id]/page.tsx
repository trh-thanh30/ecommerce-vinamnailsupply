import { VatCategoryFormView } from '@/app/views/settings/VatCategoryFormView';

export default async function EditVatCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <VatCategoryFormView taxCategoryId={id} mode="edit" />;
}
