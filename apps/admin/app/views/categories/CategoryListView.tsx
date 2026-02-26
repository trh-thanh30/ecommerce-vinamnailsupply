'use client';

import { DataTable, type Column } from '@/app/components/data-table/data-table';
import {
  useCategories,
  useCategoryStats,
  useDeleteCategory,
} from '@/app/features/categories/hooks/use-categories';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type Category } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Input } from '@repo/ui/input';
import { Skeleton } from '@repo/ui/skeleton';
import {
  CheckCircle2,
  Folder,
  Layers,
  ListTree,
  Plus,
  Search,
  Tag,
  Trash2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

export function CategoryListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    handleSort,
  } = useTableControls();

  const { data, isLoading } = useCategories({
    q: searchQuery || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const deleteCategory = useDeleteCategory();
  const categories = useMemo(() => data?.data ?? [], [data?.data]);
  const pagination = data?.pagination;

  const { data: stats, isLoading: isStatsLoading } = useCategoryStats();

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

  const columns: Column<Category>[] = [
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
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${category.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}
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
      className: 'text-right',
      cell: (category) => (
        <div className="flex items-center justify-end gap-2">
          <ConfirmDialog
            title="Delete Category"
            description={
              <>
                Are you sure you want to delete the category &quot;<strong>{category.name}</strong>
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
            onConfirm={() => deleteCategory.mutate(category.id)}
            confirmText="Delete Category"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-7rem)] overflow-hidden">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Categories</h2>
          <p className="text-muted-foreground">
            Organize your products into hierarchical collections.
          </p>
        </div>
        <Link href="/categories/create">
          <Button className="flex items-center gap-2 cursor-pointer">
            <Plus className="h-4 w-4" /> Create Category
          </Button>
        </Link>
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

      <Card className="flex flex-col flex-1 min-h-0">
        <CardHeader className="pb-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="relative w-full max-sm:max-w-none max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search categories..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Layers className="h-4 w-4" /> Tree View
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 overflow-hidden">
          <DataTable
            data={categories}
            columns={columns}
            isLoading={isLoading}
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
        </CardContent>
      </Card>
    </div>
  );
}
