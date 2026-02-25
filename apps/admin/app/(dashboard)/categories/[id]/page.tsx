import { CategoryDetailsView } from '@/app/views/categories/CategoryDetailsView';

export const metadata = {
  title: 'Edit Category',
  description: 'Edit product category details',
};

export default function CategoryDetailPage({ params }: { params: { id: string } }) {
  return <CategoryDetailsView categoryId={params.id} />;
}
