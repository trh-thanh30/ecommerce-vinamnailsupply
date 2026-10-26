import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { Badge } from '@/app/components/Badge';
import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';
import { useDeleteCategory } from '@/app/features/categories/hooks/use-categories';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { ChevronDown, ChevronRight, Folder, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

interface CategoryTreeListProps {
  categories: CategoryTree[];
}

export function CategoryTreeList({ categories }: CategoryTreeListProps) {
  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center border rounded-md border-dashed">
        <Folder className="h-12 w-12 text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium">No categories found</h3>
        <p className="text-muted-foreground">
          Try creating a new category or adjusting your search.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card overflow-hidden">
      <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b text-xs font-medium text-muted-foreground uppercase tracking-wider bg-muted/50">
        <div className="col-span-6">Category Name</div>
        <div className="col-span-2 text-center">Products</div>
        <div className="col-span-2 text-center">Status</div>
        <div className="col-span-2 text-right">Actions</div>
      </div>
      <div className="divide-y">
        {categories.map((category) => (
          <CategoryTreeItem key={category.id} category={category} level={0} />
        ))}
      </div>
    </div>
  );
}

interface CategoryTreeItemProps {
  category: CategoryTree;
  level: number;
}

function CategoryTreeItem({ category, level }: CategoryTreeItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const deleteCategory = useDeleteCategory();
  const hasChildren = category.children && category.children.length > 0;

  return (
    <>
      <div
        className={cn(
          'grid grid-cols-12 gap-4 px-4 py-3 items-center hover:bg-muted/30 transition-colors',
          level > 0 && 'bg-background/20',
        )}
      >
        <div className="col-span-6 flex items-center" style={{ paddingLeft: `${level * 24}px` }}>
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-5 w-5 rounded hover:bg-muted flex items-center justify-center shrink-0"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            ) : (
              <div className="h-5 w-5 shrink-0" />
            )}
            <Folder
              className={cn('h-4 w-4 shrink-0', level === 0 ? 'text-primary' : 'text-primary/70')}
            />
            <Link
              href={`/categories/${category.id}`}
              className={cn(
                'hover:underline truncate text-sm',
                level === 0 ? 'font-semibold' : 'font-medium',
              )}
            >
              {category.name}
            </Link>
          </div>
        </div>
        <div className="col-span-2 text-center text-sm">{category._count?.products ?? 0}</div>
        <div className="col-span-2 text-center">
          <Badge variant={category.is_active ? 'success' : 'warning'}>
            {category.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <div className="col-span-2 flex justify-end gap-1">
          <div className="hidden md:block">
            <DesktopTableActions
              label={`Actions for ${category.name}`}
              actions={[
                {
                  label: 'Edit category',
                  href: `/categories/${category.id}`,
                  icon: <Pencil className="size-4" />,
                },
                {
                  label: 'Delete category',
                  icon: <Trash2 className="size-4" />,
                  destructive: true,
                  onSelect: () => deleteCategory.mutate(category.id),
                  confirm: {
                    title: 'Delete Category',
                    confirmText: 'Delete',
                    description: (
                      <>
                        Are you sure you want to delete &quot;<strong>{category.name}</strong>
                        &quot;?{hasChildren && ' All subcategories must be moved or deleted first.'}
                        {
                          ' Every product assigned to this category will be permanently deleted. This action cannot be undone.'
                        }
                      </>
                    ),
                  },
                },
              ]}
            />
          </div>
          <div className="flex gap-1 md:hidden">
            <Link href={`/categories/${category.id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete Category"
              description={
                <>
                  Are you sure you want to delete &quot;<strong>{category.name}</strong>&quot;?
                  {hasChildren && ' All subcategories must be moved or deleted first.'}
                  {
                    ' Every product assigned to this category will be permanently deleted. This action cannot be undone.'
                  }
                </>
              }
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              }
              onConfirm={() => deleteCategory.mutate(category.id)}
              confirmText="Delete"
            />
          </div>
        </div>
      </div>
      {hasChildren && isExpanded && (
        <div className="divide-y border-l ml-4 border-dashed">
          {category.children.map((child) => (
            <CategoryTreeItem key={child.id} category={child} level={level + 1} />
          ))}
        </div>
      )}
    </>
  );
}
