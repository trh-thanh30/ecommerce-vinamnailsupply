import { CategoryListView } from '@/app/views/categories/CategoryListView';

export const metadata = {
  title: 'Categories',
  description: 'Manage your product categories',
};

export default function CategoriesPage() {
  return <CategoryListView />;
}
