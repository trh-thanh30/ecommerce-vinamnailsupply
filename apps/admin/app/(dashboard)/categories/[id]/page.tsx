import { CategoryDetailsView } from '@/app/views/categories/CategoryDetailsView';

export const metadata = {
  title: 'Edit Category',
  description: 'Edit product category details',
};

export default async function CategoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CategoryDetailsView categoryId={id} />;
}
