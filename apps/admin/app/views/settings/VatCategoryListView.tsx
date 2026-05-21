'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import { useAdminTaxCategories } from '@/app/features/tax-categories/hooks/use-tax-categories';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type TaxCategory } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  BadgePercent,
  CheckCircle2,
  Edit,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

function getStatusBadgeClass(isActive: boolean) {
  return isActive
    ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400'
    : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400';
}

function getProductCount(taxCategory: TaxCategory) {
  return taxCategory._count?.products ?? 0;
}

export function VatCategoryListView() {
  const {
    currentPage,
    pageSize,
    searchQuery,
    status,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus,
    resetAll,
  } = useTableControls();
  const debouncedSearch = useDebounce(searchQuery, 300);
  const { data = [], isLoading, isFetching, refetch } = useAdminTaxCategories();

  const filteredCategories = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return data
      .filter((item) => {
        const matchesSearch =
          !query ||
          item.code.toLowerCase().includes(query) ||
          item.name.toLowerCase().includes(query) ||
          (item.description ?? '').toLowerCase().includes(query);
        const matchesStatus =
          status === 'ALL' ||
          (status === 'ACTIVE' && item.is_active) ||
          (status === 'INACTIVE' && !item.is_active) ||
          (status === 'DEFAULT' && item.is_default);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [data, debouncedSearch, status]);

  const totalItems = filteredCategories.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const categories = useMemo(
    () => filteredCategories.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [currentPage, filteredCategories, pageSize],
  );

  const stats = useMemo(() => {
    const active = data.filter((item) => item.is_active).length;
    const inactive = data.length - active;
    const defaultCategory = data.find((item) => item.is_default);

    return [
      {
        title: 'VAT Categories',
        value: data.length.toLocaleString(),
        icon: BadgePercent,
        description: 'Configured rates',
      },
      {
        title: 'Active',
        value: active.toLocaleString(),
        icon: CheckCircle2,
        description: 'Available for products',
      },
      {
        title: 'Inactive',
        value: inactive.toLocaleString(),
        icon: XCircle,
        description: 'Hidden from product forms',
      },
      {
        title: 'Default',
        value: defaultCategory?.code ?? 'None',
        icon: ShieldCheck,
        description: 'Preselected tax category',
      },
    ];
  }, [data]);

  const hasActiveFilters = Boolean(searchQuery.trim() || status !== 'ALL');
  const filterControls = (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <Select value={status} onValueChange={setStatus}>
        <SelectTrigger className="h-10 w-full gap-2 text-left text-xs font-semibold sm:w-[170px] [&>span]:truncate">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All VAT</SelectItem>
          <SelectItem value="ACTIVE">Active</SelectItem>
          <SelectItem value="INACTIVE">Inactive</SelectItem>
          <SelectItem value="DEFAULT">Default</SelectItem>
        </SelectContent>
      </Select>
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 border border-dashed text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={resetAll}
          title="Clear filters"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  const columns: Column<TaxCategory>[] = [
    {
      header: 'VAT',
      accessorKey: 'name',
      cell: (item) => (
        <div className="min-w-0">
          <Link
            href={`/settings/vat/${item.id}`}
            className="font-medium text-primary hover:underline"
          >
            {item.name}
          </Link>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{item.code}</p>
        </div>
      ),
    },
    {
      header: 'Rate',
      accessorKey: 'rate',
      cell: (item) => <span className="font-semibold">{Number(item.rate).toFixed(2)}%</span>,
    },
    {
      header: 'Products',
      accessorKey: '_count.products',
      cell: (item) => (
        <span className="text-xs font-semibold text-muted-foreground">
          {getProductCount(item).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'is_active',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(item.is_active)}`}
          >
            {item.is_active ? 'Active' : 'Inactive'}
          </span>
          {item.is_default && (
            <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              Default
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Updated',
      accessorKey: 'updated_at',
      cell: (item) => (
        <span className="text-xs font-semibold text-muted-foreground">
          {item.updated_at ? formatDate(String(item.updated_at), { showTime: true }) : '—'}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-left',
      cell: (item) => (
        <Link href={`/settings/vat/${item.id}`}>
          <Button variant="ghost" size="icon" title="Edit VAT category">
            <Edit className="h-4 w-4" />
          </Button>
        </Link>
      ),
    },
  ];

  const renderMobileCard = (item: TaxCategory) => (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-sm">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <Link
            href={`/settings/vat/${item.id}`}
            className="block truncate text-sm font-semibold text-primary hover:underline"
          >
            {item.name}
          </Link>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {item.code}
          </p>
        </div>
        <span className="text-lg font-bold">{Number(item.rate).toFixed(2)}%</span>
      </div>
      <div className="flex items-center justify-between border-t px-4 py-3">
        <div className="flex flex-wrap gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-semibold ${getStatusBadgeClass(item.is_active)}`}
          >
            {item.is_active ? 'Active' : 'Inactive'}
          </span>
          {item.is_default && (
            <span className="rounded-full border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
              Default
            </span>
          )}
        </div>
        <Link href={`/settings/vat/${item.id}`}>
          <Button variant="outline" size="sm" className="h-8 px-3 text-xs">
            <Edit className="mr-1 h-3.5 w-3.5" />
            Edit
          </Button>
        </Link>
      </div>
    </div>
  );

  return (
    <ListLayOut>
      <div className="flex min-w-0 flex-col gap-4 sm:gap-6 md:h-full">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">VAT</h2>
            <p className="text-muted-foreground">
              Manage tax categories used by product prices, checkout, orders, and invoices.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              className="flex w-full items-center justify-center gap-2 sm:w-auto"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
              {isFetching ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/settings/vat/new" className="w-full sm:w-auto">
              <Button className="flex w-full items-center justify-center gap-2 sm:w-auto">
                <Plus className="h-4 w-4" />
                Create VAT
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => (
            <Card key={item.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                <item.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  <div className="truncate text-2xl font-bold">{item.value}</div>
                )}
                <p className="text-xs text-muted-foreground">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <DataTableCard
          data={categories}
          columns={columns}
          isLoading={isLoading}
          isFetching={isFetching}
          emptyMessage="No VAT categories found."
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search VAT by name, code, or description..."
          sortSelect={filterControls}
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={totalItems}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          renderMobileCard={renderMobileCard}
          getRowId={(item) => item.id}
        />
      </div>
    </ListLayOut>
  );
}
