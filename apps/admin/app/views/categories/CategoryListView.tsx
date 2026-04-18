'use client';

import { cn } from '@repo/ui/lib/utils';

import { type Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import {
  useCategories,
  useCategoryStats,
  useDeleteCategory,
} from '@/app/features/categories/hooks/use-categories';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, useToast, type Category } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Skeleton } from '@repo/ui/skeleton';
import {
  CheckCircle2,
  ChevronRight,
  Folder,
  ListTree,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useMemo } from 'react';

export function CategoryListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    dateRange,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setDateRange,
    handleSort,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const {
    data,
    isLoading,
    isFetching,
    refetch: refetchCategories,
  } = useCategories({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
    startDate: dateRange?.from,
    endDate: dateRange?.to,
  });

  const deleteCategory = useDeleteCategory();
  const categories = useMemo(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const {
    data: stats,
    isLoading: isStatsLoading,
    isFetching: isFetchingStats,
    refetch: refetchStats,
  } = useCategoryStats();

  const isRefreshing = isFetching || isFetchingStats;
  const { success: toastSuccess } = useToast();

  const categoryStats = useMemo(
    () => [
      {
        title: 'Total Categories',
        value: (stats?.data.total ?? 0).toString(),
        icon: Tag,
        description: 'Organized collections',
      },
      {
        title: 'Active',
        value: (stats?.data.active ?? 0).toString(),
        icon: CheckCircle2,
        description: 'Visible to customers',
      },
      {
        title: 'Inactive',
        value: (stats?.data.inactive ?? 0).toString(),
        icon: XCircle,
        description: 'Hidden in storefront',
      },
      {
        title: 'Structure',
        value: 'Hierarchical',
        icon: ListTree,
        description: 'Parent-child support',
      },
    ],
    [stats],
  );

  const columns = useMemo<Column<Category>[]>(
    () => [
      {
        header: '',
        accessorKey: 'id',
        className: 'w-[40px] px-0',
        cell: (category) => {
          const hasChildren = category.children && category.children.length > 0;
          return hasChildren ? (
            <div className="flex items-center justify-center">
              <ChevronRight className="h-4 w-4 text-muted-foreground group-data-[state=expanded]:rotate-90 transition-transform" />
            </div>
          ) : null;
        },
      },
      {
        header: 'Category Name',
        accessorKey: 'name',
        sortable: true,
        cell: (category) => (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0">
              <Folder className="h-4 w-4 text-primary" />
            </div>
            <Link
              href={`/categories/${category.id}`}
              className="hover:underline font-medium text-primary"
            >
              {category.name}
            </Link>
          </div>
        ),
      },
      {
        header: 'Slug',
        accessorKey: 'slug',
        sortable: true,
        cell: (category) => (
          <span className="text-muted-foreground font-mono text-xs">{category.slug}</span>
        ),
      },
      {
        header: 'Products',
        accessorKey: '_count.products',
        sortable: false,
        cell: (category) => <span className="font-medium">{category._count?.products ?? 0}</span>,
      },
      {
        header: 'Status',
        accessorKey: 'is_active',
        sortable: true,
        cell: (category) => (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${category.is_active ? 'bg-emerald-100 text-gray-900-700' : 'bg-amber-100 text-amber-700'}`}
          >
            {category.is_active ? 'Active' : 'Inactive'}
          </span>
        ),
      },
      {
        header: 'Created at',
        accessorKey: 'created_at',
        sortable: true,
        cell: (category) => (
          <span className="text-sm font-semibold">{formatDate(category.created_at)}</span>
        ),
      },
      {
        header: 'Actions',
        className: 'text-left',
        cell: (category) => (
          <div className="flex items-center justify-start gap-2">
            <ConfirmDialog
              title="Delete Category"
              description={
                <>
                  Are you sure you want to delete the category &quot;
                  <strong>{category.name}</strong>
                  &quot;? This action cannot be undone.
                </>
              }
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive hover:cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteCategory.mutate(category.id);
                if (!deleteCategory.isPending) {
                  toastSuccess('Category deleted successfully');
                }
              }}
              confirmText="Delete Category"
            />
          </div>
        ),
      },
    ],
    [deleteCategory, toastSuccess],
  );

  const renderSubRow = useCallback(
    (category: Category) => {
      const children = category.children ?? [];
      const hasChildren = children.length > 0;

      return (
        <div className="p-4 bg-muted/20 border-t border-b overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Folder className="h-3 w-3" />
              <span>
                Subcategories of <span className="text-primary">{category.name}</span>
              </span>
            </div>
          </div>

          {!hasChildren ? (
            <div className="py-8 text-center text-sm text-muted-foreground italic">
              Category has no subcategories
            </div>
          ) : (
            <div className="rounded-md border bg-background overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-muted/50 border-b">
                    <tr>
                      {columns.slice(1).map((col, idx) => (
                        <th
                          key={idx}
                          className={cn(
                            'h-10 px-4 text-left align-middle font-semibold text-muted-foreground whitespace-nowrap',
                            col.className,
                          )}
                        >
                          {col.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {children.map((child) => (
                      <tr key={child.id} className="border-b last:border-0 hover:bg-muted/30">
                        {columns.slice(1).map((col, idx) => (
                          <td key={idx} className={cn('p-4 py-3 align-middle', col.className)}>
                            {col.cell
                              ? col.cell(child)
                              : (child[col.accessorKey as keyof Category] as React.ReactNode)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      );
    },
    [columns],
  );

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6 h-full">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Categories</h2>
            <p className="text-muted-foreground">
              Organize your products into hierarchical collections.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex items-center gap-2 cursor-pointer"
              disabled={isRefreshing}
              onClick={() => {
                refetchCategories();
                refetchStats();
              }}
            >
              <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/categories/create">
              <Button className="flex items-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" /> Create Category
              </Button>
            </Link>
          </div>
        </div>

        {/* Category Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {isStatsLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-4 rounded-full" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-8 w-16 mb-1" />
                    <Skeleton className="h-3 w-32" />
                  </CardContent>
                </Card>
              ))
            : categoryStats.map((stat) => (
                <Card key={stat.title} className="hover:shadow-md transition-shadow">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search categories..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            data={categories}
            columns={columns}
            renderSubRow={renderSubRow}
            getRowId={(cat) => cat.id}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage="No categories found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={pagination?.total ?? 0}
            totalPages={pagination?.totalPages ?? 1}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
