'use client';

import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { Badge } from '@/app/components/Badge';
import { Input } from '@repo/ui/input';
import { cn } from '@repo/ui/lib/utils';
import { ScrollArea } from '@repo/ui/scroll-area';
import { Skeleton } from '@repo/ui/skeleton';
import { Check, Folder, Search, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

interface CategoryMultiSelectProps {
  value?: string[];
  onChange: (value: string[]) => void;
  excludeId?: string;
  placeholder?: string;
}

export function CategoryMultiSelect({
  value = [],
  onChange,
  excludeId,
  placeholder = 'Search categories...',
}: CategoryMultiSelectProps) {
  const { data: treeData, isLoading } = useCategoryTree();
  const [search, setSearch] = useState('');

  const handleToggle = useCallback(
    (categoryId: string) => {
      const category = treeData ? findCategoryById(treeData, categoryId) : null;
      const descendantIds = category ? collectDescendantIds(category) : [];
      const affectedIds = [categoryId, ...descendantIds];
      const affectedIdSet = new Set(affectedIds);
      const isSelected = value.includes(categoryId);

      onChange(
        isSelected
          ? value.filter((id) => !affectedIdSet.has(id))
          : [...value, ...affectedIds.filter((id) => !value.includes(id))],
      );
    },
    [treeData, value, onChange],
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    const processNodes = (nodes: CategoryTree[]) => {
      nodes.forEach((node) => {
        map.set(node.id, node.name);
        if (node.children) processNodes(node.children);
      });
    };
    if (treeData) processNodes(treeData);
    return map;
  }, [treeData]);

  const selectedCategories = useMemo(() => {
    return value
      .map((id) => ({ id, name: categoryMap.get(id) || 'Unknown' }))
      .filter((c) => c.name !== 'Unknown');
  }, [value, categoryMap]);

  const ancestorIds = useMemo(() => {
    if (!treeData || !excludeId) return new Set<string>();

    const ancestors = new Set<string>();
    const findPath = (nodes: CategoryTree[], targetId: string, path: string[] = []): boolean => {
      for (const node of nodes) {
        if (node.id === targetId) {
          path.forEach((id) => ancestors.add(id));
          return true;
        }
        if (node.children && node.children.length > 0) {
          if (findPath(node.children, targetId, [...path, node.id])) {
            return true;
          }
        }
      }
      return false;
    };

    findPath(treeData, excludeId);
    return ancestors;
  }, [treeData, excludeId]);

  const siblingIds = useMemo(() => {
    if (!treeData || !excludeId) return new Set<string>();

    const siblings = new Set<string>();
    let myParentId: string | null | undefined = undefined;

    const findMyParent = (nodes: CategoryTree[]): boolean => {
      for (const node of nodes) {
        if (node.id === excludeId) {
          myParentId = node.parent_id;
          return true;
        }
        if (node.children && node.children.length > 0) {
          if (findMyParent(node.children)) return true;
        }
      }
      return false;
    };

    findMyParent(treeData);

    // Only disable siblings if we have a parent (not root)
    if (myParentId) {
      const collectSiblings = (nodes: CategoryTree[]) => {
        for (const node of nodes) {
          if (node.parent_id === myParentId && node.id !== excludeId) {
            siblings.add(node.id);
          }
          if (node.children) collectSiblings(node.children);
        }
      };
      collectSiblings(treeData);
    }

    return siblings;
  }, [treeData, excludeId]);

  const disabledIds = useMemo(() => {
    const combined = new Set<string>(ancestorIds);
    siblingIds.forEach((id) => combined.add(id));
    return combined;
  }, [ancestorIds, siblingIds]);

  const filteredCategories = useMemo(() => {
    if (!treeData) return [];

    const filterTree = (nodes: CategoryTree[]): CategoryTree[] => {
      return nodes
        .filter((node) => node.id !== excludeId)
        .map((node) => ({
          ...node,
          children: node.children ? filterTree(node.children) : [],
        }))
        .filter(
          (node) =>
            node.name.toLowerCase().includes(search.toLowerCase()) ||
            (node.children && node.children.length > 0),
        );
    };

    return filterTree(treeData);
  }, [treeData, search, excludeId]);

  if (isLoading) {
    return (
      <div className="space-y-2 border rounded-md p-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-2 border rounded-md p-2 bg-card">
      <div className="relative">
        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8 h-9 text-sm"
        />
      </div>

      {selectedCategories.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-1 max-h-24 overflow-y-auto scrollbar-thin">
          {selectedCategories.map((category) => (
            <Badge
              key={category.id}
              variant="secondary"
              className="pl-2 pr-1 h-6 flex items-center gap-1 text-xs font-normal"
            >
              <span className="">{category.name}</span>
              <button
                type="button"
                onClick={() => handleToggle(category.id)}
                className="hover:bg-muted-foreground/20 rounded-full p-0.5 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      <ScrollArea
        className={cn('h-100 max-h-full', selectedCategories.length > 0 ? 'h-54' : 'h-100')}
      >
        <div className="space-y-1 py-1 h-full">
          {filteredCategories.length === 0 ? (
            <div className="text-center flex items-center justify-center py-6 text-sm text-muted-foreground h-full">
              No categories found.
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filteredCategories.map((node) => (
                <CategoryItem
                  key={node.id}
                  node={node}
                  level={0}
                  selectedIds={value}
                  onToggle={handleToggle}
                  disabledIds={disabledIds}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="pt-2 border-t text-[10px] text-muted-foreground flex justify-between">
        <span>{value.length} selected</span>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="hover:text-primary transition-colors"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}

interface CategoryItemProps {
  node: CategoryTree;
  level: number;
  selectedIds: string[];
  onToggle: (id: string) => void;
  disabledIds?: Set<string>;
}

function CategoryItem({ node, level, selectedIds, onToggle, disabledIds }: CategoryItemProps) {
  const isSelected = selectedIds.includes(node.id);
  const isDisabled = disabledIds?.has(node.id);

  const handleToggleCategory = useCallback(() => {
    if (isDisabled) return;
    onToggle(node.id);
  }, [node.id, onToggle, isDisabled]);

  // const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
  //   e.stopPropagation();
  // }, []);

  return (
    <div className="space-y-1">
      <div
        className={cn(
          'flex items-center gap-2 py-1.5 px-2 hover:bg-muted/50 rounded-sm transition-colors group outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:bg-muted/50',
          isSelected && 'bg-surface-subtle',
          isDisabled ? 'opacity-40 cursor-not-allowed grayscale' : 'cursor-pointer',
        )}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleToggleCategory}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggleCategory();
          }
        }}
      >
        <div className="flex items-center justify-center w-4 h-4 border rounded-sm">
          {isSelected && <Check className="h-3 w-3 text-primary" />}
        </div>
        <Folder
          className={cn(
            'h-3.5 w-3.5 shrink-0',
            isSelected ? 'text-primary' : 'text-muted-foreground',
          )}
        />
        <span
          className={cn(
            'text-sm truncate',
            isSelected ? 'font-medium text-primary' : 'text-foreground',
          )}
        >
          {node.name}
        </span>
        {node._count && node._count.products > 0 && (
          <span className="text-[10px] text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
            {node._count.products} products
          </span>
        )}
      </div>

      {node.children && node.children.length > 0 && (
        <div className="divide-y divide-border/30">
          {node.children.map((child) => (
            <CategoryItem
              key={child.id}
              node={child}
              level={level + 1}
              selectedIds={selectedIds}
              onToggle={onToggle}
              disabledIds={disabledIds}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function findCategoryById(categories: CategoryTree[], id: string): CategoryTree | null {
  for (const category of categories) {
    if (category.id === id) return category;
    const child = findCategoryById(category.children || [], id);
    if (child) return child;
  }

  return null;
}

function collectDescendantIds(category: CategoryTree): string[] {
  return (category.children || []).flatMap((child) => [child.id, ...collectDescendantIds(child)]);
}
