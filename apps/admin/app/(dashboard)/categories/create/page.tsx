import { CategoryFormView } from '@/app/views/categories/CategoryFormView';

export const metadata = {
  title: 'Add Category',
  description: 'Create a new product category',
};

export default function CreateCategoryPage() {
  return <CategoryFormView mode="create" />;
}
