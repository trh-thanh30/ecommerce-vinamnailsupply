'use client';

import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

interface CategorySelectProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  excludeId?: string;
  placeholder?: string;
}

export function CategorySelect({
  value,
  onChange,
  excludeId,
  placeholder = 'None (Top Level)',
}: CategorySelectProps) {
  const { data: tree, isLoading } = useCategoryTree();

  const renderOptions = (items: CategoryTree[], level = 0) => {
    return items.flatMap((item) => {
      if (item.id === excludeId) return [];

      const options = [
        <SelectItem key={item.id} value={item.id}>
          {'\u00A0'.repeat(level * 4)}
          {item.name}
        </SelectItem>,
      ];

      if (item.children && item.children.length > 0) {
        options.push(...renderOptions(item.children, level + 1));
      }

      return options;
    });
  };

  return (
    <Select
      value={value || 'none'}
      onValueChange={(val) => onChange(val === 'none' ? null : val)}
      disabled={isLoading}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">{placeholder}</SelectItem>
        {!isLoading && tree && renderOptions(tree)}
      </SelectContent>
    </Select>
  );
}
