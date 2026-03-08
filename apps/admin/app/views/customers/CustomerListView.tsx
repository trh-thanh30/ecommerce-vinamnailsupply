'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Customer } from '@/app/features/customers/api/customer.api';
import { useCustomers, useDeleteCustomer } from '@/app/features/customers/hooks/use-customers';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, useToast } from '@repo/shared';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { cn } from '@repo/ui/lib/utils';
import { Edit, Plus, RefreshCw, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';

export function CustomerListView() {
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

  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data, isLoading, isFetching, refetch } = useCustomers({
    q: debouncedSearch || undefined,
    limit: pageSize,
    page: currentPage,
    sort_by: sortField || 'created_at',
    sort: sortOrder || 'desc',
  });

  const deleteCustomer = useDeleteCustomer();
  const { success: toastSuccess, error: toastError } = useToast();

  const customers = useMemo<Customer[]>(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const columns: Column<Customer>[] = [
    {
      header: 'Customer',
      accessorKey: 'full_name',
      sortable: true,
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
              <span className="font-medium">{customer.user?.full_name || 'Guest'}</span>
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
        <div className="flex items-center justify-start gap-2">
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
                onError: (err) => {
                  toastError(err.message || 'Failed to delete customer');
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Customers</h2>
          <p className="text-muted-foreground">Manage your store customers and users.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="flex items-center gap-2 cursor-pointer"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Link href="/customers/create">
            <Button className="flex items-center gap-2 cursor-pointer">
              <Plus className="h-4 w-4" /> Add Customer
            </Button>
          </Link>
        </div>
      </div>

      <DataTableCard
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search customers..."
        data={customers}
        columns={columns}
        getRowId={(c) => c.id}
        isLoading={isLoading}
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
      />
    </ListLayOut>
  );
}
