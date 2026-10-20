'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Customer } from '@/app/features/customers/api/customer.api';
import { useCustomers, useDeleteCustomer } from '@/app/features/customers/hooks/use-customers';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, STORE_TIME_ZONE, useToast } from '@repo/shared';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ArrowUpDown, Calendar, Edit, Plus, RefreshCw, Trash2, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

const customerCreatedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: STORE_TIME_ZONE,
});

export function CustomerListView() {
  const {
    currentPage,
    pageSize,
    sortField,
    searchQuery,
    sortOrder,
    status: customerRole,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus: setCustomerRole,
    handleSort,
    clearSort,
    setSortDirect,
  } = useTableControls();

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching, refetch } = useCustomers({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    customer_role: customerRole === 'ALL' ? undefined : (customerRole as 'MEMBER' | 'WHOLESALE'),
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const deleteCustomer = useDeleteCustomer();
  const { success: toastSuccess, error: toastError } = useToast();
  const customers = useMemo<Customer[]>(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
    customerRole !== 'ALL' ||
    (sortField && sortOrder && !(sortField === 'created_at' && sortOrder === 'desc')),
  );
  const sortSelect = (
    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
      <Select value={customerRole} onValueChange={setCustomerRole}>
        <SelectTrigger className="h-10 w-full gap-2 text-left text-xs font-semibold sm:w-[170px] [&>span]:truncate">
          <div className="flex min-w-0 items-center gap-2">
            <UserRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <SelectValue placeholder="Customer role" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL" className="text-xs font-medium text-muted-foreground">
            All roles
          </SelectItem>
          <SelectItem value="MEMBER" className="text-xs font-medium">
            Member
          </SelectItem>
          <SelectItem value="WHOLESALE" className="text-xs font-medium">
            Wholesale
          </SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={sortField && sortOrder ? `${sortField}__${sortOrder}` : 'created_at__desc'}
        onValueChange={(value) => {
          if (value === 'none') {
            clearSort();
            return;
          }

          const [field, order] = value.split('__');
          if (field) {
            setSortDirect(field, (order ?? 'desc') as 'asc' | 'desc');
          }
        }}
      >
        <SelectTrigger className="h-10 w-full gap-2 text-left text-xs font-semibold sm:w-[210px] [&>span]:truncate">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <SelectValue placeholder="Sort customers" />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="created_at__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Newest first</span>
            </div>
          </SelectItem>
          <SelectItem value="created_at__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Oldest first</span>
            </div>
          </SelectItem>
          <SelectItem value="full_name__asc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <UserRound className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Name A-Z</span>
            </div>
          </SelectItem>
          <SelectItem value="full_name__desc" className="text-xs font-medium">
            <div className="flex items-center gap-2">
              <UserRound className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Name Z-A</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10 shrink-0 border border-dashed text-muted-foreground transition-all hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            setSearchQuery('');
            setCustomerRole('ALL');
            setSortDirect('created_at', 'desc');
          }}
          title="Clear filters"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );

  const columns: Column<Customer>[] = [
    {
      header: 'Customer',
      accessorKey: 'full_name',
      cell: (customer) => {
        const fallbackId =
          customer.user?.full_name?.charAt(0).toUpperCase() ||
          customer.username.charAt(0).toUpperCase() ||
          'C';

        return (
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarImage
                src={customer.user?.avatar_url || ''}
                alt={customer.user?.full_name || customer.username}
              />
              <AvatarFallback>{fallbackId}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-medium">{customer.user?.full_name || customer.username}</span>
              <span className="text-xs text-muted-foreground">{customer.email}</span>
            </div>
          </div>
        );
      },
    },
    {
      header: 'Username',
      accessorKey: 'username',
      sortable: true,
    },
    {
      header: 'Phone',
      accessorKey: 'phone',
      sortable: true,
    },
    {
      header: 'Email Verified',
      accessorKey: 'user.is_verified',
      className: 'text-left',
      cell: (customer) => {
        const isVerified = Boolean(customer.user?.is_verified);

        return (
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold',
              isVerified
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {isVerified ? 'Verified' : 'Unverified'}
          </span>
        );
      },
    },
    {
      header: 'Tier',
      accessorKey: 'customer_tier',
      cell: (customer) => (
        <span className="text-xs font-medium uppercase tracking-wide">
          {customer.customer_tier || 'MEMBER'}
        </span>
      ),
    },
    {
      header: 'Created At',
      accessorKey: 'created_at',
      sortable: true,
      cell: (customer) => (
        <span className="text-muted-foreground">
          {formatDate(customer.created_at, { showTime: true })}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (customer) => (
        <div className="flex items-center justify-end gap-2">
          <Link href={`/customers/edit/${customer.id}`}>
            <Button variant="ghost" size="icon" className="hover:cursor-pointer">
              <Edit className="h-4 w-4" />
            </Button>
          </Link>

          <ConfirmDialog
            title="Delete Customer"
            description={
              <>
                Are you sure you want to delete the customer &quot;
                <strong>{customer.user?.full_name || customer.username}</strong>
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
              deleteCustomer.mutate(customer.id, {
                onSuccess: () => {
                  toastSuccess('Customer deleted successfully');
                },
                onError: (error) => {
                  toastError(error.message || 'Failed to delete customer');
                },
              });
            }}
            confirmText="Delete Customer"
          />
        </div>
      ),
    },
  ];

  return (
    <ListLayOut>
      <div className="flex flex-col gap-6 h-full">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Customers</h2>
            <p className="text-muted-foreground">Manage your store customers and users.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="flex-1 items-center gap-2 cursor-pointer sm:flex-none"
              disabled={isFetching}
              onClick={() => refetch()}
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
              {isFetching ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Link href="/customers/create" className="flex-1 sm:flex-none">
              <Button className="w-full flex items-center justify-center gap-2 cursor-pointer">
                <Plus className="h-4 w-4" /> Add Customer
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <DataTableCard
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search customers..."
            data={customers}
            columns={columns}
            getRowId={(c) => c.id}
            isLoading={isLoading}
            isFetching={isFetching}
            sortSelect={sortSelect}
            emptyMessage="No customers found."
            sortField={sortField}
            sortOrder={sortOrder}
            onSort={handleSort}
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            renderMobileCard={(customer) => {
              const fallbackId =
                customer.user?.full_name?.charAt(0).toUpperCase() ||
                customer.username.charAt(0).toUpperCase() ||
                'C';

              return (
                <article className="min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background">
                  <div className="flex min-w-0 items-start gap-3 p-3 pb-0">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage
                        src={customer.user?.avatar_url || ''}
                        alt={customer.user?.full_name || customer.username}
                      />
                      <AvatarFallback>{fallbackId}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-5 text-foreground [overflow-wrap:anywhere]">
                        {customer.user?.full_name || customer.username}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                        {customer.email}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 p-3">
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Username</dt>
                      <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                        {customer.username}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Customer tier</dt>
                      <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                        {customer.customer_tier || 'MEMBER'}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Phone</dt>
                      <dd className="text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
                        {customer.phone || '—'}
                      </dd>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <dt className="text-xs text-muted-foreground">Created</dt>
                      <dd className="text-xs font-medium leading-5 text-foreground">
                        <time
                          dateTime={new Date(customer.created_at).toISOString()}
                          title={formatDate(customer.created_at, { showTime: true })}
                        >
                          {customerCreatedDateFormatter.format(new Date(customer.created_at))}
                        </time>
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap items-center gap-1 border-t border-border/70 px-3 py-2">
                    <p className="mr-auto inline-flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          customer.user?.is_verified ? 'bg-emerald-500' : 'bg-amber-500',
                        )}
                      />
                      {customer.user?.is_verified ? 'Email verified' : 'Email unverified'}
                    </p>
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="h-10 shrink-0 gap-1.5 px-2"
                    >
                      <Link href={`/customers/edit/${customer.id}`}>
                        <Edit className="h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                    <ConfirmDialog
                      title="Delete Customer"
                      description={`Are you sure you want to delete "${customer.user?.full_name || customer.username}"?`}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 shrink-0 text-destructive hover:bg-destructive/10"
                          aria-label={`Delete ${customer.user?.full_name || customer.username}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      }
                      onConfirm={() => {
                        deleteCustomer.mutate(customer.id, {
                          onSuccess: () => toastSuccess('Customer deleted successfully'),
                        });
                      }}
                      confirmText="Delete"
                    />
                  </div>
                </article>
              );
            }}
          />
        </div>
      </div>
    </ListLayOut>
  );
}
