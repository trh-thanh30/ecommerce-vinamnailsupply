'use client';

import type { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import ListLayOut from '@/app/components/layout/list';
import type { Customer } from '@/app/features/customers/api/customer.api';
import {
  useCustomerOrders,
  useCustomers,
  useDeleteCustomer,
} from '@/app/features/customers/hooks/use-customers';
import { useDebounce } from '@/app/hooks/use-debounce';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { formatDate, type Order, useToast } from '@repo/shared';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { Button } from '@repo/ui/button';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { cn } from '@repo/ui/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  ArrowUpDown,
  Calendar,
  Edit,
  Eye,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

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
          <CustomerOrdersDialog customer={customer} />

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
                <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
                  <div className="p-4 space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage
                            src={customer.user?.avatar_url || ''}
                            alt={customer.user?.full_name || customer.username}
                          />
                          <AvatarFallback>{fallbackId}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-base truncate">
                            {customer.user?.full_name || customer.username}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {customer.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-muted/30 p-3 rounded-lg border border-border/50">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Username
                        </span>
                        <span className="text-sm font-medium mt-0.5 truncate">
                          {customer.username}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Customer Tier
                        </span>
                        <span className="text-sm font-semibold text-primary mt-0.5">
                          {customer.customer_tier || 'MEMBER'}
                        </span>
                      </div>
                      <div className="flex flex-col col-span-2">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Email Verified
                        </span>
                        <span className="mt-0.5 text-sm font-semibold">
                          {customer.user?.is_verified ? 'Verified' : 'Unverified'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-lg border border-dashed border-border/70 px-3 py-3">
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Phone
                        </span>
                        <span className="mt-0.5 truncate text-xs font-medium">
                          {customer.phone || '—'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Created
                        </span>
                        <span className="mt-0.5 text-xs font-medium">
                          {formatDate(customer.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t bg-muted/5 px-4 py-2.5">
                    <CustomerOrdersDialog customer={customer} />
                    <Link href={`/customers/edit/${customer.id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-4 text-xs font-semibold hover:cursor-pointer"
                      >
                        Edit
                      </Button>
                    </Link>
                    <ConfirmDialog
                      title="Delete Customer"
                      description={`Are you sure you want to delete "${customer.user?.full_name || customer.username}"?`}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:cursor-pointer"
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
                </div>
              );
            }}
          />
        </div>
      </div>
    </ListLayOut>
  );
}

function CustomerOrdersDialog({ customer }: { customer: Customer }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data, isLoading, isFetching } = useCustomerOrders(
    customer.id,
    {
      page,
      limit: pageSize,
      sort_by: 'created_at',
      sort: 'desc',
    },
    open,
  );

  const orders = useMemo<Order[]>(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const orderColumns: Column<Order>[] = [
    {
      header: 'Order Code',
      accessorKey: 'order_code',
      cell: (order) => (
        <span className="font-mono text-xs font-semibold uppercase">#{order.order_code}</span>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'created_at',
      cell: (order) => formatDate(order.created_at, { showTime: true }),
    },
    {
      header: 'Items',
      accessorKey: 'items',
      cell: (order) => order.items?.length || 0,
    },
    {
      header: 'Total',
      accessorKey: 'total_amount',
      cell: (order) => Number(order.total_amount).toLocaleString(),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (order) => <span className="text-xs font-medium uppercase">{order.status}</span>,
    },
    {
      header: 'Details',
      accessorKey: 'id',
      cell: (order) => (
        <Link href={`/orders/${order.order_code}`}>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Eye className="h-4 w-4" />
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setPage(1);
          setPageSize(10);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:cursor-pointer">
          <ShoppingBag className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className={`w-full  sm:max-w-5xl ${orders.length === 0 ? 'h-fit' : 'h-full sm:h-[85vh] sm:max-h-[85vh]'} flex flex-col p-0 rounded-none sm:rounded-xl overflow-hidden`}
      >
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>Customer Orders</DialogTitle>
          <DialogDescription>
            Order history for {customer.user?.full_name || customer.username}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-auto p-6">
          <DataTableCard
            data={orders}
            columns={orderColumns}
            getRowId={(order) => order.id}
            isLoading={isLoading}
            isFetching={isFetching}
            emptyMessage="This customer has no orders yet."
            currentPage={page}
            pageSize={pageSize}
            totalItems={totalItems}
            totalPages={totalPages}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            renderMobileCard={(order) => (
              <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-primary">
                      #{order.order_code}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                      {order.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-muted/30 p-3 rounded-lg">
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                        Date
                      </span>
                      <span className="text-xs font-medium mt-0.5">
                        {formatDate(order.created_at)}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                        Total
                      </span>
                      <span className="text-sm font-bold">
                        ${Number(order.total_amount).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
                        Items
                      </span>
                      <span className="text-xs font-medium mt-0.5">
                        {order.items?.length || 0} items
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end px-4 py-2 bg-muted/10 border-t">
                  <Link href={`/orders/${order.order_code}`}>
                    <Button variant="outline" size="sm" className="h-8 px-4 text-xs font-semibold">
                      View
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
