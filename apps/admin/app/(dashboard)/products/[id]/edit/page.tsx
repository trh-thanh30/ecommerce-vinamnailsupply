import { ProductFormView } from '@/app/views/products/ProductFormView';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // In a real app, we would fetch the product data here
  // For now, we'll pass some mock initial data
  const mockInitialData = {
    id,
    name: 'Classic Leather Jacket',
    sku: 'JKT-001',
    base_price: 199,
    status: 'ACTIVE' as const,
    is_featured: true,
    category_id: '1',
  };

  return <ProductFormView mode="edit" initialData={mockInitialData} />;
}
