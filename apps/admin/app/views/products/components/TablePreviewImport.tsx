import { Column } from '@/app/components/data-table/data-table';
import { DataTableCard } from '@/app/components/data-table/data-table-card';
import {
  ProductImportColumnMapping,
  ProductImportDraftItem,
  ProductImportSession,
} from '@/app/features/product-import/api/product-import.api';
import { useTableControls } from '@/app/hooks/use-table-controls';
import { IssueList } from '@/app/views/products/components/IssueList';
import { MappingPanel } from '@/app/views/products/components/MappingPanel';
import { statusVariant } from '@/app/views/products/utils';
import { ApiError } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { UseMutationResult } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export function PreviewTable({
  session,
  isUpdating,
  mappingDraft,
  updateMapping,
  setMappingDraft,
  applyMapping,
  onEdit,
  onSelect,
}: {
  session: ProductImportSession;
  isUpdating: boolean;
  mappingDraft: ProductImportSession['mapping'];
  updateMapping: UseMutationResult<
    ProductImportSession,
    ApiError,
    ProductImportColumnMapping,
    unknown
  >;
  setMappingDraft: (mapping: ProductImportSession['mapping']) => void;
  applyMapping: () => void;
  onEdit: (item: ProductImportDraftItem) => void;
  onSelect: (itemKey: string, selected: boolean) => void;
}) {
  const [isOpenMapping, setIsOpenMapping] = useState(false);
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
      if (statusFilter !== 'all' && item.status !== statusFilter) {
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
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  const pageItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);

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
            disabled={item.status === 'error' || isUpdating}
            onCheckedChange={(checked) => onSelect(item.key, Boolean(checked))}
          />
        ),
      },
      {
        header: 'Status',
        cell: (item) => <Badge variant={statusVariant(item.status)}>{item.status}</Badge>,
      },
      {
        header: 'Product',
        className: 'min-w-[220px] font-medium',
        cell: (item) => item.product.name || 'Unnamed',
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
        cell: (item) =>
          item.product.base_price === undefined
            ? '-'
            : `£${Number(item.product.base_price).toFixed(2)}`,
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
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onEdit(item)}
            title="Edit product draft"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        ),
      },
    ],
    [isUpdating, onEdit, onSelect],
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
        sortSelect={
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setIsOpenMapping(true)}
            >
              Open setting mapping
            </Button>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="h-10 w-full min-w-36 sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
      <Dialog open={isOpenMapping} onOpenChange={setIsOpenMapping}>
        <DialogContent className="sm:max-w-5xl max-w-full">
          <DialogHeader>
            <DialogTitle>Update admin credentials</DialogTitle>
            <DialogDescription>
              <MappingPanel
                headers={session.headers}
                mapping={mappingDraft}
                isPending={updateMapping.isPending}
                onChange={setMappingDraft}
                onApply={applyMapping}
              />
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}
