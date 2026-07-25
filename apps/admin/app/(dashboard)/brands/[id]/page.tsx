import { BrandFormView } from '@/app/views/brands/BrandFormView';

export default async function BrandEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BrandFormView id={id} isEdit />;
}
