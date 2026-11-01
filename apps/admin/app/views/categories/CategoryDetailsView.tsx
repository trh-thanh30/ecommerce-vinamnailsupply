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

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 sm:space-y-6">
        <Skeleton className="h-8 w-40 sm:h-10 sm:w-48" />
        <Card className="min-w-0">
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
      <div className="flex min-h-[60vh] items-center justify-center py-12">
        <div className="max-w-md text-center">
          <h3 className="text-lg font-medium">Category not found</h3>
          <p className="mt-1 text-muted-foreground">
            The category you are looking for does not exist or has been deleted.
          </p>
          <Button
            variant="outline"
            className="mt-4 w-full sm:w-auto"
            onClick={() => router.push('/categories')}
          >
            Back to Categories
          </Button>
        </div>
      </div>
    );
  }

  return (
    <CategoryFormView
      categoryId={categoryId}
      initialData={{
        name: category.name,
        description: category.description ?? '',
        image_url: category.image_url ?? '',
        banner_url: category.banner_url ?? '',
        parent_id: category.parent_id,
        is_active: category.is_active,
        child_ids: category.child_ids || [],
      }}
      mode="edit"
    />
  );
}
