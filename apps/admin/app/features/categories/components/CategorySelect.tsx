'use client';

import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Folder } from 'lucide-react';
import { useMemo } from 'react';

interface CategorySelectProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  excludeId?: string;
  placeholder?: string;
  'aria-invalid'?: boolean;
  disabled?: boolean;
  activeOnly?: boolean;
}

interface FlatCategoryOption {
  id: string;
  name: string;
  level: number;
  isLast: boolean;
  hasChildren: boolean;
}

export function CategorySelect({
  value,
  onChange,
  excludeId,
  placeholder = 'None (Top Level)',
  'aria-invalid': ariaInvalid,
  disabled = false,
  activeOnly = false,
}: CategorySelectProps) {
  const { data: tree, isLoading } = useCategoryTree();

  const flatOptions = useMemo(() => {
    if (!tree) return [];

    const flatten = (items: CategoryTree[], level = 0): FlatCategoryOption[] => {
      return items.flatMap((item, index) => {
        if (item.id === excludeId) return [];
        if (activeOnly && !item.is_active) return [];
        return [
          {
            id: item.id,
            name: item.name,
            level,
            isLast: index === items.length - 1,
            hasChildren: !!(item.children && item.children.length > 0),
          },
          ...(item.children ? flatten(item.children, level + 1) : []),
        ];
      });
    };

    return flatten(tree);
  }, [tree, excludeId, activeOnly]);

  const selectedName = useMemo(() => {
    return flatOptions.find((opt) => opt.id === value)?.name;
  }, [flatOptions, value]);

  return (
    <Select
      value={value || 'none'}
      onValueChange={(val) => onChange(val === 'none' ? null : val)}
      disabled={isLoading || disabled}
    >
      <SelectTrigger className="w-full" aria-invalid={ariaInvalid}>
        <SelectValue placeholder={placeholder}>{selectedName || placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-75">
        <SelectItem value="none" className="font-medium text-muted-foreground italic">
          {placeholder}
        </SelectItem>
        {!isLoading &&
          flatOptions.map((opt) => (
            <SelectItem key={opt.id} value={opt.id} className="cursor-pointer py-2">
              <div className="flex items-center gap-2 w-full overflow-hidden">
                {opt.level > 0 && (
                  <div
                    className="flex shrink-0 items-center justify-end"
                    style={{ width: `${opt.level * 20}px` }}
                  >
                    <span className="text-muted-foreground/50 font-mono text-[10px] mr-1">
                      {opt.isLast ? '└─' : '├─'}
                    </span>
                  </div>
                )}
                <Folder
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    opt.level === 0 ? 'text-primary' : 'text-muted-foreground/50',
                  )}
                />
                <span
                  className={cn(
                    'truncate text-sm',
                    opt.level === 0 ? 'font-semibold' : 'font-medium text-muted-foreground/95',
                  )}
                >
                  {opt.name}
                </span>
              </div>
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

// Add cn utility locally if missing in this file scope, or import it
import { cn } from '@repo/ui/lib/utils';
