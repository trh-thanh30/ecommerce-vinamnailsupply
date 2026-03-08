import { CategoryListView } from '@/app/views/categories/CategoryListView';

export const metadata = {
  title: 'Ecommerce | Manage Categories ',
  description: 'Manage your product categories',
};

export default function CategoriesPage() {
  return <CategoryListView />;
}
