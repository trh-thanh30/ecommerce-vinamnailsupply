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
import { useExportExcel } from '@/app/hooks/use-export-excel';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE, useToast, type Category } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Skeleton } from '@repo/ui/skeleton';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Edit,
  Folder,
  ListTree,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';

const categoryCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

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
  const [isOpenActionsPopover, setIsOpenActionsPopover] = useState(false);

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { exportExcel, isExporting } = useExportExcel();

  const handleExportExcel = () => {
    exportExcel(
      '/categories/export',
      {
        q: debouncedSearch || undefined,
      },
      'category.xlsx',
    );
  };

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
            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center shrink-0">
              <Folder className="h-4 w-4 text-foreground" />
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
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${category.is_active ? 'bg-emerald-50 text-emerald-500' : 'bg-red-50 text-red-500'}`}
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
            <Link href={`/categories/${category.id}`}>
              <Button
                variant="ghost"
                size="icon"
                className="hover:cursor-pointer"
                aria-label={`Edit ${category.name}`}
                title="Edit category"
              >
                <Edit className="h-4 w-4" />
              </Button>
            </Link>
            <ConfirmDialog
              title="Delete Category"
              description={
                <>
                  Are you sure you want to delete the category &quot;
                  <strong>{category.name}</strong>
                  &quot;? This will permanently delete every product assigned to this category. This
                  action cannot be undone.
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
                deleteCategory.mutate(category.id, {
                  onSuccess: () => toastSuccess('Category deleted successfully'),
                });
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

  const renderMobileCard = useCallback(
    (category: Category) => {
      const children = category.children ?? [];
      const imageUrl = category.image_url || category.thumbnail_url;

      return (
        <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
          <Link
            href={`/categories/${category.id}`}
            className="relative block aspect-square w-full overflow-hidden bg-muted/20 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            aria-label={`View ${category.name}`}
          >
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={category.name}
                fill
                className="object-contain"
                sizes="(max-width: 767px) 100vw, 320px"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Folder className="h-12 w-12 text-muted-foreground/60" aria-hidden="true" />
              </div>
            )}
          </Link>
          <div className="space-y-3 p-3">
            <dl className="min-w-0 space-y-3">
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Category name</dt>
                <dd>
                  <Link
                    href={`/categories/${category.id}`}
                    className="line-clamp-2 text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
                    title={category.name}
                  >
                    {category.name}
                  </Link>
                </dd>
              </div>
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Slug</dt>
                <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
                  {category.slug}
                </dd>
              </div>
            </dl>

            <dl className="grid grid-cols-2 gap-3">
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Products</dt>
                <dd className="text-base font-semibold tabular-nums text-foreground">
                  {category._count?.products ?? 0}
                </dd>
              </div>
              <div className="min-w-0 space-y-1">
                <dt className="text-xs text-muted-foreground">Created</dt>
                <dd className="text-xs font-medium leading-5 text-foreground">
                  <time dateTime={category.created_at} title={formatDate(category.created_at)}>
                    {categoryCreatedDateFormatter.format(new Date(category.created_at))}
                  </time>
                </dd>
              </div>
            </dl>
            <div className="min-w-0 space-y-1">
              <p className="text-xs text-muted-foreground">Subcategories</p>
              {children.length > 0 ? (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 min-w-0 max-w-full justify-start gap-1 px-0 text-xs font-medium text-foreground has-[>svg]:px-0"
                    >
                      <span className="truncate">View {children.length} subcategories</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bottom-0 top-auto flex max-h-[82dvh] w-full max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-t-2xl border-x-0 border-b-0 p-0 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom sm:bottom-auto sm:top-[50%] sm:max-h-[85vh] sm:w-[calc(100vw-2rem)] sm:max-w-md sm:translate-y-[-50%] sm:rounded-lg sm:border sm:data-[state=closed]:slide-out-to-left-1/2 sm:data-[state=closed]:slide-out-to-top-[48%] sm:data-[state=open]:slide-in-from-left-1/2 sm:data-[state=open]:slide-in-from-top-[48%]">
                    <DialogHeader className="shrink-0 border-b px-4 pb-3 pt-4 text-left sm:px-5 sm:py-4">
                      <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/30 sm:hidden" />
                      <DialogTitle className="pr-8 text-base">Subcategories</DialogTitle>
                      <DialogDescription className="min-w-0 text-xs sm:text-sm">
                        <span className="block truncate">{category.name}</span>
                        <span className="mt-0.5 block text-[11px] font-medium text-muted-foreground">
                          {children.length} items
                        </span>
                      </DialogDescription>
                    </DialogHeader>
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                      <div className="grid gap-2 p-4 sm:p-5">
                        {children.map((child) => (
                          <Link
                            key={child.id}
                            href={`/categories/${child.id}`}
                            className="flex min-h-16 min-w-0 items-center justify-between gap-3 rounded-lg border border-border/70 px-3 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                                <Folder className="h-4 w-4 text-foreground" />
                              </div>
                              <div className="min-w-0">
                                <span className="block truncate text-sm font-semibold">
                                  {child.name}
                                </span>
                                <span className="block truncate text-[11px] font-mono text-muted-foreground">
                                  {child.slug}
                                </span>
                                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                                  {child._count?.products ?? 0} products
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              ) : (
                <p className="text-xs font-medium text-foreground">No subcategories</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-border/70 px-3 py-2">
            <p className="mr-auto inline-flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
              <span
                aria-hidden="true"
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  category.is_active ? 'bg-emerald-500' : 'bg-amber-500',
                )}
              />
              {category.is_active ? 'Active' : 'Inactive'}
            </p>
            <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-2 px-3">
              <Link href={`/categories/${category.id}`}>
                <Edit className="h-4 w-4" />
                Edit
              </Link>
            </Button>
            <ConfirmDialog
              title="Delete Category"
              description={
                <>
                  Are you sure you want to delete the category &quot;
                  <strong>{category.name}</strong>
                  &quot;? This will permanently delete every product assigned to this category. This
                  action cannot be undone.
                </>
              }
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  aria-label={`Delete ${category.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
              onConfirm={() => {
                deleteCategory.mutate(category.id, {
                  onSuccess: () => toastSuccess('Category deleted successfully'),
                });
              }}
              confirmText="Delete Category"
            />
          </div>
        </article>
      );
    },
    [deleteCategory, toastSuccess],
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Categories</h2>
            <p className="text-muted-foreground">
              Organize your products into hierarchical collections.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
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
              <Button className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto">
                <Plus className="h-4 w-4" /> Create Category
              </Button>
            </Link>
            <Popover open={isOpenActionsPopover} onOpenChange={setIsOpenActionsPopover}>
              <PopoverTrigger asChild>
                <Button
                  size={'lg'}
                  variant="outline"
                  className="flex w-full items-center justify-center gap-2 cursor-pointer sm:w-auto"
                >
                  Actions
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      isOpenActionsPopover && 'rotate-180',
                    )}
                  />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-(--radix-popover-trigger-width) sm:w-48 p-1" align="end">
                <div className="flex flex-col gap-0.5">
                  <Link className="flex" href="/categories/import">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-left text-sm font-normal h-9 px-2 hover:cursor-pointer"
                    >
                      <Upload className="h-4 w-4" /> Import
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    className="w-full justify-start text-left text-sm font-normal h-9 px-2 hover:cursor-pointer"
                    onClick={handleExportExcel}
                    disabled={isExporting}
                  >
                    <Download className={cn('h-4 w-4', isExporting && 'animate-bounce')} />
                    {isExporting ? 'Exporting...' : 'Export Excel'}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Category Stats Cards */}
        <div className="grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-4">
          {isStatsLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="min-w-0">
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
                <Card key={stat.title} className="min-w-0 transition-shadow hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="min-w-0 truncate text-sm font-medium">
                      {stat.title}
                    </CardTitle>
                    <stat.icon className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                  </CardContent>
                </Card>
              ))}
        </div>

        <div className="flex min-w-0 flex-col lg:flex-1 lg:min-h-0">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search categories..."
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            showDatePicker={true}
            data={categories}
            columns={columns}
            renderMobileCard={renderMobileCard}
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
