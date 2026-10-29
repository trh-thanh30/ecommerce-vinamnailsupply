import { DesktopTableActions } from '@/app/components/data-table/DesktopTableActions';
import { TableFilterSelect } from '@/app/components/data-table/table-filters';
import { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import {
  ProductImportColumnMapping,
  ProductImportDraftItem,
  ProductImportSession,
} from '@/app/features/product-import/api/product-import.api';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { IssueList } from '@/app/views/products/components/IssueList';
import { ImportMappingPanel, MappingPanel } from '@/app/views/products/components/MappingPanel';
import { formatImportStatus, statusVariant } from '@/app/views/products/utils';
import { ApiError, formatGBP, useDropdown, useToast } from '@repo/shared';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectValue } from '@repo/ui/select';
import { UseMutationResult } from '@tanstack/react-query';
import { CheckCircle2, CheckSquare, ChevronDown, Pencil, RotateCcw, Square } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';

function formatImportPrice(value?: number) {
  return value === undefined ? '-' : formatGBP(value);
}

export type ImportPreviewStatus = 'valid' | 'warning' | 'error';

export type ImportPreviewItem = {
  key: string;
  selected: boolean;
  status: ImportPreviewStatus;
};

export type ImportPreviewStatusCounts = {
  valid: number;
  warning: number;
  error: number;
};

export type ImportPreviewMappingField<TMapping extends object> = {
  key: keyof TMapping & string;
  label: string;
};

export function ImportPreviewTable<TItem extends ImportPreviewItem, TMapping extends object>({
  items,
  headers,
  columns,
  emptyMessage,
  searchPlaceholder,
  mappingDraft,
  mappingFields,
  statusCounts,
  isUpdating,
  isUpdatingSelection,
  isReadOnly = false,
  renderMobileCard,
  searchValues,
  setMappingDraft,
  applyMapping,
  onMappingApplied,
  onBulkSelect,
  onSelectValidOnly,
  onSelectOnly,
}: {
  items: TItem[];
  headers: string[];
  columns: Array<Column<TItem>>;
  emptyMessage: string;
  searchPlaceholder: string;
  mappingDraft: TMapping;
  mappingFields: Array<ImportPreviewMappingField<TMapping>>;
  statusCounts: ImportPreviewStatusCounts;
  isUpdating: boolean;
  isUpdatingSelection: boolean;
  isReadOnly?: boolean;
  renderMobileCard: (item: TItem, index: number) => ReactNode;
  searchValues: (item: TItem) => Array<string | number | boolean | null | undefined>;
  setMappingDraft: (mapping: TMapping) => void;
  applyMapping: () => Promise<void>;
  onMappingApplied?: () => void;
  onBulkSelect: (itemKeys: string[], selected: boolean, affectedCount: number) => void;
  onSelectValidOnly?: () => void;
  onSelectOnly?: (itemKeys: string[], count: number) => void;
}) {
  const toast = useToast();
  const [isOpenMapping, setIsOpenMapping] = useState(false);
  const { isOpen, open, close } = useDropdown();
  const {
    currentPage,
    pageSize,
    searchQuery,
    status,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus,
  } = useTableControls();

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const statusFilter = status.toLowerCase();

    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      return searchValues(item).some((value) => value?.toString().toLowerCase().includes(query));
    });
  }, [items, searchQuery, searchValues, status]);

  const totalItems = filteredItems.length;
  const selectableFilteredItems = filteredItems.filter((item) => item.status !== 'error');
  const selectableFilteredKeys = selectableFilteredItems.map((item) => item.key);
  const selectedFilteredCount = selectableFilteredItems.filter((item) => item.selected).length;
  const unselectedFilteredCount = selectableFilteredItems.length - selectedFilteredCount;
  const validFilteredItems = useMemo(
    () => filteredItems.filter((item) => item.status === 'valid'),
    [filteredItems],
  );
  const hasSelectableFilteredItems = selectableFilteredItems.length > 0;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  const pageItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function handleStatusChange(nextStatus: string) {
    setStatus(nextStatus);
    const label = nextStatus === 'ALL' ? 'all statuses' : nextStatus;
    toast.success(`Showing ${label} rows`);
  }

  function openMappingDialog() {
    if (isReadOnly) return;
    setIsOpenMapping(true);
  }

  async function handleApplyMapping() {
    await applyMapping();
    setIsOpenMapping(false);
    window.requestAnimationFrame(() => {
      onMappingApplied?.();
    });
  }

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, setCurrentPage, totalPages]);

  return (
    <>
      <DataTableCard
        data={pageItems}
        columns={columns}
        emptyMessage={emptyMessage}
        getRowId={(item) => item.key}
        searchQuery={searchQuery}
        searchPlaceholder={searchPlaceholder}
        onSearchChange={setSearchQuery}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        isFetching={isUpdating}
        renderMobileCard={renderMobileCard}
        sortSelect={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
            <Popover open={isOpen} onOpenChange={(val) => (val ? open() : close())}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={!hasSelectableFilteredItems || isReadOnly || isUpdatingSelection}
                  title="Selection options"
                >
                  <CheckSquare className="mr-2 h-4 w-4" />
                  Select options ({selectedFilteredCount}/{selectableFilteredItems.length})
                  <ChevronDown className="ml-2 h-4 w-4 text-muted-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="z-50 flex w-64 flex-col gap-1 p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-full cursor-pointer justify-start px-3 text-sm"
                  disabled={selectedFilteredCount === selectableFilteredItems.length}
                  onClick={() => {
                    if (status !== 'ALL') {
                      onSelectOnly?.(selectableFilteredKeys, selectableFilteredItems.length);
                    } else {
                      onBulkSelect(selectableFilteredKeys, true, unselectedFilteredCount);
                    }
                    close();
                  }}
                >
                  <CheckSquare className="mr-2 h-4 w-4 text-muted-foreground" />
                  Select all ({selectableFilteredItems.length})
                </Button>
                {status === 'ALL' ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-full cursor-pointer justify-start px-3 text-sm"
                    disabled={validFilteredItems.length === 0}
                    onClick={() => {
                      onSelectValidOnly?.();
                      close();
                    }}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                    Select valid only ({validFilteredItems.length})
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-full cursor-pointer justify-start px-3 text-sm"
                  disabled={!selectedFilteredCount}
                  onClick={() => {
                    onBulkSelect(selectableFilteredKeys, false, selectedFilteredCount);
                    close();
                  }}
                >
                  <Square className="mr-2 h-4 w-4 text-muted-foreground" />
                  Unselect all ({selectedFilteredCount})
                </Button>
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              disabled={isReadOnly}
              onClick={openMappingDialog}
            >
              Open setting mapping
            </Button>
            <Select value={status} onValueChange={handleStatusChange}>
              <TableFilterSelect className="w-full min-w-36 sm:w-40">
                <SelectValue />
              </TableFilterSelect>
              <SelectContent>
                <SelectItem value="ALL">All statuses ({items.length})</SelectItem>
                <SelectItem value="valid">Valid ({statusCounts.valid})</SelectItem>
                <SelectItem value="warning">Warning ({statusCounts.warning})</SelectItem>
                <SelectItem value="error">Error ({statusCounts.error})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
      <Dialog open={isOpenMapping && !isReadOnly} onOpenChange={setIsOpenMapping}>
        <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl sm:rounded-lg">
          <DialogHeader className="shrink-0 border-b px-5 pb-4 pt-6 pr-12 text-left">
            <DialogTitle>Update import mapping</DialogTitle>
            <DialogDescription>Map spreadsheet columns to import fields.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <ImportMappingPanel
              headers={headers}
              fields={mappingFields}
              mapping={mappingDraft}
              onChange={setMappingDraft}
            />
          </div>
          <div className="flex shrink-0 flex-col gap-2 border-t bg-background px-5 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMappingDraft({} as TMapping)}
              disabled={isReadOnly || Object.keys(mappingDraft).length === 0}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Clear mapping
            </Button>
            <Button onClick={handleApplyMapping} disabled={isReadOnly}>
              Apply mapping
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PreviewTable({
  session,
  isUpdating,
  isUpdatingSelection,
  isReadOnly = false,
  mappingDraft,
  updateMapping,
  setMappingDraft,
  applyMapping,
  restoreDefaultMapping,
  onMappingApplied,
  onEdit,
  onSelect,
  onBulkSelect,
  onSelectValidOnly,
  onSelectOnly,
}: {
  session: ProductImportSession;
  isUpdating: boolean;
  isUpdatingSelection: boolean;
  isReadOnly?: boolean;
  mappingDraft: ProductImportSession['mapping'];
  updateMapping: UseMutationResult<
    ProductImportSession,
    ApiError,
    ProductImportColumnMapping,
    unknown
  >;
  setMappingDraft: (mapping: ProductImportSession['mapping']) => void;
  applyMapping: () => Promise<void>;
  restoreDefaultMapping: () => void;
  onMappingApplied?: () => void;
  onEdit: (item: ProductImportDraftItem) => void;
  onSelect: (itemKey: string, selected: boolean) => void;
  onBulkSelect: (itemKeys: string[], selected: boolean, affectedCount: number) => void;
  onSelectValidOnly?: () => void;
  onSelectOnly?: (itemKeys: string[], count: number) => void;
}) {
  const toast = useToast();
  const [isOpenMapping, setIsOpenMapping] = useState(false);
  const { isOpen, open, close } = useDropdown();
  const {
    currentPage,
    pageSize,
    searchQuery,
    status,
    setCurrentPage,
    setPageSize,
    setSearchQuery,
    setStatus,
  } = useTableControls();

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const statusFilter = status.toLowerCase();

    return session.items.filter((item) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'edited'
          ? Boolean(item.manually_edited) && item.status !== 'error'
          : statusFilter === 'resolved'
            ? Boolean(item.resolved_error) && item.status !== 'error'
            : item.status === statusFilter);
      if (!matchesStatus) {
        return false;
      }

      if (!query) return true;

      return [
        item.product.name,
        item.product.sku,
        item.product.brand_name,
        item.product.category_path,
        item.status,
      ].some((value) => value?.toString().toLowerCase().includes(query));
    });
  }, [searchQuery, session.items, status]);

  const totalItems = filteredItems.length;
  const selectableFilteredItems = filteredItems.filter((item) => item.status !== 'error');
  const selectableFilteredKeys = selectableFilteredItems.map((item) => item.key);
  const selectedFilteredCount = selectableFilteredItems.filter((item) => item.selected).length;
  const unselectedFilteredCount = selectableFilteredItems.length - selectedFilteredCount;
  const validFilteredItems = useMemo(
    () => filteredItems.filter((item) => item.status === 'valid'),
    [filteredItems],
  );
  const editedItemCount = useMemo(
    () =>
      session.items.filter((item) => Boolean(item.manually_edited) && item.status !== 'error')
        .length,
    [session.items],
  );
  const resolvedItemCount = useMemo(
    () =>
      session.items.filter((item) => Boolean(item.resolved_error) && item.status !== 'error')
        .length,
    [session.items],
  );
  const hasSelectableFilteredItems = selectableFilteredItems.length > 0;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  const pageItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function handleStatusChange(nextStatus: string) {
    setStatus(nextStatus);
    const label = nextStatus === 'ALL' ? 'all statuses' : nextStatus;
    toast.success(`Showing ${label} products`);
  }

  function openMappingDialog() {
    if (isReadOnly) return;
    setMappingDraft(session.mapping);
    setIsOpenMapping(true);
  }

  function handleMappingOpenChange(open: boolean) {
    if (open && isReadOnly) return;
    if (open) {
      setMappingDraft(session.mapping);
    }
    setIsOpenMapping(open);
  }

  async function handleApplyMapping() {
    await applyMapping();
    setIsOpenMapping(false);
    window.requestAnimationFrame(() => {
      onMappingApplied?.();
    });
  }

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, setCurrentPage, totalPages]);

  const columns = useMemo<Array<Column<ProductImportDraftItem>>>(
    () => [
      {
        header: 'Use',
        className: 'w-12',
        cell: (item) => (
          <Checkbox
            checked={item.selected}
            disabled={isReadOnly || item.status === 'error' || isUpdating}
            onCheckedChange={(checked) => onSelect(item.key, Boolean(checked))}
          />
        ),
      },
      {
        header: 'Status',
        cell: (item) => (
          <Badge variant={statusVariant(item.status)}>{formatImportStatus(item)}</Badge>
        ),
      },
      {
        header: 'Product',
        className: 'min-w-[220px] font-medium',
        cell: (item) => (
          <span className="font-medium text-foreground">{item.product.name || 'Unnamed'}</span>
        ),
      },
      {
        header: 'SKU',
        cell: (item) => item.product.sku || '-',
      },
      {
        header: 'Brand',
        cell: (item) => item.product.brand_name || '-',
      },
      {
        header: 'Category',
        cell: (item) => item.product.category_path || '-',
      },
      {
        header: 'Price',
        cell: (item) => formatImportPrice(item.product.base_price),
      },
      {
        header: 'Variants',
        cell: (item) => item.variants.length,
      },
      {
        header: 'Issues',
        className: 'min-w-[260px]',
        cell: (item) => <IssueList item={item} />,
      },
      {
        header: 'Actions',
        className: 'text-right',
        cell: (item) => (
          <DesktopTableActions
            label="Row actions"
            actions={[
              {
                label: 'Edit product draft',
                onSelect: () => onEdit(item),
                icon: <Pencil className="h-4 w-4" />,
                disabled: isReadOnly,
              },
            ]}
          />
        ),
      },
    ],
    [isReadOnly, isUpdating, onEdit, onSelect],
  );

  return (
    <>
      <DataTableCard
        data={pageItems}
        columns={columns}
        emptyMessage="No products found in this import."
        getRowId={(item) => item.key}
        searchQuery={searchQuery}
        searchPlaceholder="Search imported products..."
        onSearchChange={setSearchQuery}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
        isFetching={isUpdating}
        renderMobileCard={(item) => {
          const imageCount =
            item.product.images.length +
            item.variants.filter((variant) => Boolean(variant.image_url)).length;

          return (
            <div className="rounded-md border bg-background p-3">
              <div className="flex min-w-0 items-start gap-3">
                <Checkbox
                  checked={item.selected}
                  disabled={isReadOnly || item.status === 'error' || isUpdating}
                  onCheckedChange={(checked) => onSelect(item.key, Boolean(checked))}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="break-words text-sm font-medium">
                    {item.product.name || 'Unnamed'}
                  </div>
                  <div className="truncate text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                    SKU: {item.product.sku || '-'}
                  </div>
                  <div className="truncate text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
                    HAS IMAGE: {imageCount}
                  </div>
                </div>
                <Badge variant={statusVariant(item.status)} className="shrink-0">
                  {formatImportStatus(item)}
                </Badge>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs min-[420px]:grid-cols-4">
                <div className="min-w-0 rounded-md bg-surface-subtle px-3 py-2">
                  <div className="text-muted-foreground">Brand</div>
                  <div className="truncate font-medium">{item.product.brand_name || '-'}</div>
                </div>
                <div className="min-w-0 rounded-md bg-surface-subtle px-3 py-2">
                  <div className="text-muted-foreground">Category</div>
                  <div className="truncate font-medium">{item.product.category_path || '-'}</div>
                </div>
                <div className="min-w-0 rounded-md bg-surface-subtle px-3 py-2">
                  <div className="text-muted-foreground">Price</div>
                  <div className="font-medium">{formatImportPrice(item.product.base_price)}</div>
                </div>
                <div className="min-w-0 rounded-md bg-surface-subtle px-3 py-2">
                  <div className="text-muted-foreground">Variants</div>
                  <div className="font-medium">{item.variants.length}</div>
                </div>
              </div>

              <div className="mt-3 border-t pt-3">
                <IssueList item={item} />
              </div>

              <div className="mt-3 flex justify-end border-t pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isReadOnly}
                  onClick={() => onEdit(item)}
                  title="Edit product draft"
                  className="w-full sm:w-auto"
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit draft
                </Button>
              </div>
            </div>
          );
        }}
        sortSelect={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
            <Popover open={isOpen} onOpenChange={(val) => (val ? open() : close())}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={!hasSelectableFilteredItems || isReadOnly || isUpdatingSelection}
                  title="Selection options"
                >
                  <CheckSquare className="mr-2 h-4 w-4" />
                  Select options ({selectedFilteredCount}/{selectableFilteredItems.length})
                  <ChevronDown className="ml-2 h-4 w-4 text-muted-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="start" className="w-64 p-2 flex flex-col gap-1 z-50">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start h-9 px-3 text-sm cursor-pointer"
                  disabled={selectedFilteredCount === selectableFilteredItems.length}
                  onClick={() => {
                    if (status !== 'ALL') {
                      onSelectOnly?.(selectableFilteredKeys, selectableFilteredItems.length);
                    } else {
                      onBulkSelect(selectableFilteredKeys, true, unselectedFilteredCount);
                    }
                    close();
                  }}
                >
                  <CheckSquare className="mr-2 h-4 w-4 text-muted-foreground" />
                  Select all ({selectableFilteredItems.length})
                </Button>
                {status === 'ALL' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full justify-start h-9 px-3 text-sm cursor-pointer"
                    disabled={validFilteredItems.length === 0}
                    onClick={() => {
                      onSelectValidOnly?.();
                      close();
                    }}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-600" />
                    Select valid only ({validFilteredItems.length})
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start h-9 px-3 text-sm cursor-pointer"
                  disabled={!selectedFilteredCount}
                  onClick={() => {
                    onBulkSelect(selectableFilteredKeys, false, selectedFilteredCount);
                    close();
                  }}
                >
                  <Square className="mr-2 h-4 w-4 text-muted-foreground" />
                  Unselect all ({selectedFilteredCount})
                </Button>
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              disabled={isReadOnly}
              onClick={openMappingDialog}
            >
              Open setting mapping
            </Button>
            <Select value={status} onValueChange={handleStatusChange}>
              <TableFilterSelect className="w-full min-w-36 sm:w-40">
                <SelectValue />
              </TableFilterSelect>
              <SelectContent>
                <SelectItem value="ALL">All statuses ({session.items.length})</SelectItem>
                <SelectItem value="valid">Valid ({session.summary.valid_products})</SelectItem>
                <SelectItem value="warning">
                  Warning ({session.summary.warning_products})
                </SelectItem>
                <SelectItem value="resolved">Resolved ({resolvedItemCount})</SelectItem>
                <SelectItem value="edited">Edited ({editedItemCount})</SelectItem>
                <SelectItem value="error">Error ({session.summary.error_products})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
      <Dialog open={isOpenMapping && !isReadOnly} onOpenChange={handleMappingOpenChange}>
        <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl sm:rounded-lg">
          <DialogHeader className="shrink-0 border-b px-5 pb-4 pt-6 pr-12 text-left">
            <DialogTitle>Update import mapping</DialogTitle>
            <DialogDescription>Map spreadsheet columns to product import fields.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
            <MappingPanel
              headers={session.headers}
              mapping={mappingDraft}
              onChange={setMappingDraft}
            />
          </div>
          <div className="flex shrink-0 flex-col gap-2 border-t bg-background px-5 py-4 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setMappingDraft({})}
              disabled={
                isReadOnly || updateMapping.isPending || Object.keys(mappingDraft).length === 0
              }
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Clear mapping
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={restoreDefaultMapping}
              disabled={isReadOnly || updateMapping.isPending}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Restore default
            </Button>
            <Button onClick={handleApplyMapping} disabled={isReadOnly || updateMapping.isPending}>
              Apply mapping
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
