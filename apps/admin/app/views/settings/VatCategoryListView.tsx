'use client';
import { ResetRefreshButton } from '@/app/components/data-table/ResetRefreshButton';
import { taxCategoryKeys } from '@/app/features/tax-categories/api/tax-category.api';
import { useQueryClient } from '@tanstack/react-query';
import { StatCard, StatCardSkeleton } from '@/app/components/stat-card';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';
import { Badge } from '@/app/components/Badge';

import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';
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
import { Card, CardContent } from '@repo/ui/card';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectValue } from '@repo/ui/select';
import { Skeleton } from '@repo/ui/skeleton';
import {
  AlertTriangle,
  BadgePercent,
  CheckCircle2,
  Info,
  Edit,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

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
  const queryClient = useQueryClient();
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
  const { data = [], isLoading, isFetching } = useAdminTaxCategories();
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
        <TableFilterSelect className="w-full sm:w-[170px]">
          <SelectValue placeholder="Status" />
        </TableFilterSelect>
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
          <Link href={`/vat/${item.id}`} className="font-medium text-foreground hover:underline">
            {item.name}
          </Link>
          <p className="mt-1 font-mono text-xs text-foreground/70">{item.code}</p>
        </div>
      ),
    },
    {
      header: 'Rate',
      accessorKey: 'rate',
      cell: (item) => <span className="font-normal">{Number(item.rate).toFixed(2)}%</span>,
    },
    {
      header: 'Products',
      accessorKey: '_count.products',
      cell: (item) => (
        <span className="text-xs font-normal text-foreground/70">
          {getProductCount(item).toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'is_active',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <Badge variant={item.is_active ? 'success' : 'warning'}>
            {item.is_active ? 'Active' : 'Inactive'}
          </Badge>
          {item.is_default && <Badge variant="secondary">Default</Badge>}
        </div>
      ),
    },
    {
      header: 'Updated',
      accessorKey: 'updated_at',
      cell: (item) => (
        <span className="text-xs font-normal text-foreground/70">
          {item.updated_at ? formatDate(String(item.updated_at), { showTime: true }) : '—'}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-left',
      cell: (item) => (
        <DesktopTableActions
          label="Row actions"
          actions={[
            {
              label: 'Edit VAT category',
              href: `/vat/${item.id}`,
              icon: <Edit className="h-4 w-4" />,
            },
          ]}
        />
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
            <Badge variant={item.is_active ? 'success' : 'warning'}>
              {item.is_active ? 'Active' : 'Inactive'}
            </Badge>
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
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">VAT</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage tax categories used by product prices, checkout, orders, and invoices.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ResetRefreshButton
              onReset={resetAll}
              isFetching={isFetching || isAuditFetching}
              onRefresh={() =>
                queryClient.invalidateQueries(
                  { queryKey: taxCategoryKeys.all },
                  { throwOnError: true },
                )
              }
            />
            <Link href="/vat/new" className="w-full sm:w-auto">
              <Button className="flex w-full items-center justify-center gap-2 sm:w-auto">
                <Plus className="h-4 w-4" />
                Create VAT
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) =>
            isLoading ? (
              <StatCardSkeleton key={item.title} />
            ) : (
              <StatCard
                key={item.title}
                title={item.title}
                value={item.value}
                icon={item.icon}
                description={item.description}
              />
            ),
          )}
        </div>

        <Card
          className="min-w-0 overflow-hidden border-border/70 shadow-none"
          aria-label="VAT data audit"
        >
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex shrink-0 items-center gap-2">
                <h3
                  className="whitespace-nowrap text-base font-semibold leading-6"
                  title={auditTitle}
                >
                  VAT data audit
                </h3>
                <Badge
                  variant={
                    isAuditLoading ? 'secondary' : auditState === 'pass' ? 'success' : 'warning'
                  }
                >
                  {isAuditLoading
                    ? 'Checking'
                    : auditState === 'pass'
                      ? 'Ready'
                      : `${auditIssuesCount} issue(s)`}
                </Badge>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1.5 px-2.5 text-xs"
                disabled={isAuditFetching}
                onClick={() => refetchAudit()}
                aria-label="Run VAT data audit"
                aria-busy={isAuditFetching}
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', isAuditFetching && 'animate-spin')}
                  aria-hidden="true"
                />
                Audit
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Checks VAT defaults and saved tax data on orders.
            </p>
            <div className="border-t border-border/70 pt-1 sm:pt-3">
              {isAuditLoading ? (
                <Skeleton className="h-40 w-full sm:h-16" />
              ) : (
                <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 sm:gap-y-3 xl:grid-cols-5">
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
  const Icon = status === 'warn' ? AlertTriangle : status === 'info' ? Info : CheckCircle2;

  return (
    <div
      className={cn(
        'flex min-w-0 items-center justify-between gap-3 border-b border-border/60 py-1.5 text-xs last:border-b-0 sm:flex-col sm:items-start sm:gap-1.5 sm:border-b-0 sm:py-0',
        status === 'pass' && 'text-emerald-700',
        status === 'warn' && 'text-amber-700',
        status === 'info' && 'text-sky-700',
      )}
    >
      <p className="leading-5 text-muted-foreground">{label}</p>
      <div className="flex shrink-0 items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="text-sm font-semibold tabular-nums">{value.toLocaleString()}</span>
      </div>
    </div>
  );
}
