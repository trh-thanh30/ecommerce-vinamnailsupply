'use client';

import { useCategory } from '@/app/features/categories/hooks/use-categories';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader } from '@repo/ui/card';
import { Skeleton } from '@repo/ui/skeleton';
import { useRouter } from 'next/navigation';
import { CategoryFormView } from './CategoryFormView';

interface CategoryDetailsViewProps {
  categoryId: string;
}

export function CategoryDetailsView({ categoryId }: CategoryDetailsViewProps) {
  const router = useRouter();
  const { data: category, isLoading, error } = useCategory(categoryId);
  console.log(category?.name);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-full" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="text-center py-20 h-screen flex items-center justify-center">
        <h3 className="text-lg font-medium">Category not found</h3>
        <p className="text-muted-foreground mt-1">
          The category you are looking for does not exist or has been deleted.
        </p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/categories')}>
          Back to Categories
        </Button>
      </div>
    );
  }

  return (
    <CategoryFormView
      categoryId={categoryId}
      initialData={{
        name: category.name,
        description: category.description ?? '',
        parent_id: category.parent_id,
        is_active: category.is_active,
        child_ids: category.child_ids || [],
      }}
      mode="edit"
    />
  );
}
