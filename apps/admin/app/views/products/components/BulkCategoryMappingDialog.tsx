'use client';

import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { ProductImportSession } from '@/app/features/product-import/api/product-import.api';
import { useUpdateProductImportCategoryMapping } from '@/app/features/product-import/hooks/use-product-import';
import { CategoryTreePicker } from '@/app/views/products/components/product-import-dialog/CategoryTreePicker';
import { flattenCategoryTree } from '@/app/views/products/components/product-import-item-utils';
import { getErrorMessage } from '@/app/views/products/utils';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type ConflictGroup = {
  sourcePath: string;
  itemCount: number;
};

function normalizePath(path?: string) {
  return (
    path
      ?.split(/>|\/|,|\|/)
      .map((part) => part.trim().toLowerCase())
      .filter(Boolean)
      .join(' | ') ?? ''
  );
}

export function BulkCategoryMappingDialog({
  sessionId,
  session,
  disabled,
}: {
  sessionId: string;
  session: ProductImportSession;
  disabled: boolean;
}) {
  const toast = useToast();
  const { data: categoryTree = [] } = useCategoryTree();
  const updateCategoryMapping = useUpdateProductImportCategoryMapping(sessionId);
  const [open, setOpen] = useState(false);
  const [activeSourcePath, setActiveSourcePath] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [categoryQuery, setCategoryQuery] = useState('');

  const conflictGroups = useMemo(() => {
    const groups = new Map<string, ConflictGroup>();
    for (const item of session.items) {
      if (!item.errors.some((issue) => issue.code === 'category_path_mismatch')) {
        continue;
      }
      const sourcePath = item.product.category_path?.trim();
      const key = normalizePath(sourcePath);
      if (!sourcePath || !key) continue;
      const current = groups.get(key);
      groups.set(key, {
        sourcePath: current?.sourcePath ?? sourcePath,
        itemCount: (current?.itemCount ?? 0) + 1,
      });
    }
    return Array.from(groups.values());
  }, [session.items]);

  const categoryOptions = useMemo(() => flattenCategoryTree(categoryTree), [categoryTree]);
  const filteredCategoryOptions = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    if (!query) return categoryOptions;
    return categoryOptions.filter((category) => category.path.toLowerCase().includes(query));
  }, [categoryOptions, categoryQuery]);
  const activeGroup =
    conflictGroups.find((group) => group.sourcePath === activeSourcePath) ?? conflictGroups[0];

  useEffect(() => {
    if (!conflictGroups.length) {
      setActiveSourcePath('');
      return;
    }
    if (!conflictGroups.some((group) => group.sourcePath === activeSourcePath)) {
      setActiveSourcePath(conflictGroups[0].sourcePath);
    }
  }, [activeSourcePath, conflictGroups]);

  useEffect(() => {
    setSelectedCategoryId('');
    setCategoryQuery('');
  }, [activeSourcePath]);

  async function applyMapping() {
    if (!activeGroup || !selectedCategoryId) return;
    try {
      await updateCategoryMapping.mutateAsync({
        source_path: activeGroup.sourcePath,
        category_id: selectedCategoryId,
      });
      toast.success(
        `Mapped category for ${activeGroup.itemCount} product${activeGroup.itemCount === 1 ? '' : 's'}`,
      );
      setSelectedCategoryId('');
      setCategoryQuery('');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not map category'));
    }
  }

  if (!conflictGroups.length) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled}>
          Resolve categories ({conflictGroups.length})
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Resolve category conflicts</DialogTitle>
          <DialogDescription>
            Map one imported source path to an existing category. The mapping applies to every
            matching product in this session.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Imported category path</Label>
            <Select value={activeGroup?.sourcePath} onValueChange={setActiveSourcePath}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {conflictGroups.map((group) => (
                  <SelectItem key={group.sourcePath} value={group.sourcePath}>
                    {group.sourcePath} ({group.itemCount})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeGroup && (
            <p className="text-sm text-muted-foreground">
              This will update {activeGroup.itemCount} matching product
              {activeGroup.itemCount === 1 ? '' : 's'}.
            </p>
          )}

          <div className="space-y-2">
            <Label>Map to existing category</Label>
            <CategoryTreePicker
              options={filteredCategoryOptions}
              value={selectedCategoryId}
              query={categoryQuery}
              onQueryChange={setCategoryQuery}
              onChange={(category) => setSelectedCategoryId(category?.id ?? '')}
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button
            type="button"
            disabled={!selectedCategoryId || updateCategoryMapping.isPending}
            onClick={applyMapping}
          >
            {updateCategoryMapping.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Apply to {activeGroup?.itemCount ?? 0} products
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
