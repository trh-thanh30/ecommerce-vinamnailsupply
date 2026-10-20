'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import {
  useAdminTaxCategories,
  useTaxProductionAudit,
} from '@/app/features/tax-categories/hooks/use-tax-categories';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE, type TaxCategory } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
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

const vatUpdatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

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
  const {
    data: audit,
    isLoading: isAuditLoading,
    isFetching: isAuditFetching,
    refetch: refetchAudit,
  } = useTaxProductionAudit();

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
  const auditState = audit?.ready ? 'pass' : 'review';
  const auditTitle = audit?.ready ? 'VAT data audit passed' : 'VAT data audit needs review';
  const activeDefaults = audit?.active_default_tax_category_count ?? 0;
  const activeTaxCategories = audit?.active_tax_category_count ?? 0;
  const productsMissingTaxCategory = audit?.active_products_missing_tax_category_count ?? 0;
  const ordersVatEnabledWithZeroAmount = audit?.orders_vat_enabled_with_zero_amount_count ?? 0;
  const orderItemsPositiveRateWithZeroAmount =
    audit?.order_items_positive_rate_with_zero_amount_count ?? 0;
  const auditIssuesCount =
    (activeDefaults === 1 ? 0 : 1) +
    (activeTaxCategories > 0 ? 0 : 1) +
    ordersVatEnabledWithZeroAmount +
    orderItemsPositiveRateWithZeroAmount;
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
          <Link href={`/vat/${item.id}`} className="font-medium text-primary hover:underline">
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
            <span className="inline-flex items-center rounded-full border border-primary/20  px-2.5 py-0.5 text-xs font-semibold text-primary">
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
        <Link href={`/vat/${item.id}`}>
          <Button variant="ghost" size="icon" title="Edit VAT category">
            <Edit className="h-4 w-4" />
          </Button>
        </Link>
      ),
    },
  ];

  const renderMobileCard = (item: TaxCategory) => (
    <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
      <dl className="space-y-3 p-3">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">VAT name</dt>
          <dd>
            <Link
              href={`/vat/${item.id}`}
              className="line-clamp-2 text-sm font-semibold leading-5 text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-primary [overflow-wrap:anywhere]"
              title={item.name}
            >
              {item.name}
            </Link>
          </dd>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Code</dt>
          <dd className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
            {item.code}
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Rate</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
              {Number(item.rate).toFixed(2)}%
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-xs text-muted-foreground">Products</dt>
            <dd className="text-base font-semibold tabular-nums text-foreground">
              {getProductCount(item).toLocaleString('en-GB')}
            </dd>
          </div>
        </div>
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-muted-foreground">Updated</dt>
          <dd className="text-xs font-medium leading-5 text-foreground">
            {item.updated_at ? (
              <time
                dateTime={new Date(item.updated_at).toISOString()}
                title={formatDate(String(item.updated_at), { showTime: true })}
              >
                {vatUpdatedDateFormatter.format(new Date(item.updated_at))}
              </time>
            ) : (
              '—'
            )}
          </dd>
        </div>
      </dl>
      <div className="flex items-center gap-2 border-t border-border/70 px-3 py-2">
        <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-muted-foreground">
          <p className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                'h-1.5 w-1.5 shrink-0 rounded-full',
                item.is_active ? 'bg-emerald-500' : 'bg-amber-500',
              )}
            />
            {item.is_active ? 'Active' : 'Inactive'}
          </p>
          {item.is_default && (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Default
            </span>
          )}
        </div>
        <Button asChild variant="ghost" size="sm" className="h-10 shrink-0 gap-2 px-3">
          <Link href={`/vat/${item.id}`}>
            <Edit className="h-4 w-4" />
            Edit
          </Link>
        </Button>
      </div>
    </article>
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
              onClick={() => {
                refetch();
                refetchAudit();
              }}
            >
              <RefreshCw
                className={cn('h-4 w-4', (isFetching || isAuditFetching) && 'animate-spin')}
              />
              {isFetching || isAuditFetching ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/vat/new" className="w-full sm:w-auto">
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

        <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
          <CardContent className="flex flex-col gap-4 p-3 sm:p-4">
            <div className="flex min-w-0 items-start gap-3">
              <div
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center',
                  auditState === 'pass' ? 'text-emerald-700' : 'text-amber-700',
                )}
              >
                {auditState === 'pass' ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold leading-tight">{auditTitle}</h3>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      auditState === 'pass' ? 'text-emerald-700' : 'text-amber-700',
                    )}
                  >
                    {auditState === 'pass' ? 'Ready' : `${auditIssuesCount} issue(s)`}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Production data check for defaults, order VAT snapshots, and tax lines.
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-4 border-t border-border/70 pt-4 sm:flex-row sm:items-center">
              {isAuditLoading ? (
                <Skeleton className="h-8 w-full lg:w-96" />
              ) : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:flex-1 sm:grid-cols-3 xl:grid-cols-5">
                  <AuditMetric
                    label="Default"
                    value={activeDefaults}
                    status={activeDefaults === 1 ? 'pass' : 'warn'}
                  />
                  <AuditMetric
                    label="Active"
                    value={activeTaxCategories}
                    status={activeTaxCategories > 0 ? 'pass' : 'warn'}
                  />
                  <AuditMetric
                    label="Missing VAT"
                    value={productsMissingTaxCategory}
                    status="info"
                  />
                  <AuditMetric
                    label="Zero VAT orders"
                    value={ordersVatEnabledWithZeroAmount}
                    status={ordersVatEnabledWithZeroAmount === 0 ? 'pass' : 'warn'}
                  />
                  <AuditMetric
                    label="Zero tax lines"
                    value={orderItemsPositiveRateWithZeroAmount}
                    status={orderItemsPositiveRateWithZeroAmount === 0 ? 'pass' : 'warn'}
                  />
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="h-10 w-full shrink-0 gap-2 text-xs sm:w-auto"
                disabled={isAuditFetching}
                onClick={() => refetchAudit()}
              >
                <RefreshCw className={cn('h-3.5 w-3.5', isAuditFetching && 'animate-spin')} />
                Audit
              </Button>
            </div>
          </CardContent>
        </Card>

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

function AuditMetric({
  label,
  value,
  status,
}: {
  label: string;
  value: number;
  status: 'pass' | 'warn' | 'info';
}) {
  const Icon = status === 'warn' ? AlertTriangle : CheckCircle2;

  return (
    <div
      className={cn(
        'min-w-0 space-y-1 text-xs',
        status === 'pass' && 'text-emerald-700',
        status === 'warn' && 'text-amber-700',
        status === 'info' && 'text-sky-700',
      )}
    >
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="text-sm font-semibold tabular-nums">{value.toLocaleString()}</span>
      </div>
      <p className="leading-5 text-muted-foreground">{label}</p>
    </div>
  );
}
