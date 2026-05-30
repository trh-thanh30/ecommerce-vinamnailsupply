import type { CategoryOption } from '@/app/views/products/components/product-import-item-utils';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Folder } from 'lucide-react';

export function CategoryTreePicker({
  options,
  value,
  query,
  onQueryChange,
  onChange,
}: {
  options: CategoryOption[];
  value?: string;
  query: string;
  onQueryChange: (query: string) => void;
  onChange: (category: CategoryOption | undefined) => void;
}) {
  const selectedCount = value ? 1 : 0;

  return (
    <div className="rounded-md border bg-background">
      <div className="border-b p-2">
        <Input
          value={query}
          placeholder="Search categories..."
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </div>

      <div className="max-h-64 overflow-y-auto p-1">
        {options.map((category) => {
          const selected = value === category.id;

          return (
            <div
              key={category.id}
              className="flex min-w-0 items-center gap-2 rounded-sm px-2 py-2 hover:bg-muted"
              style={{ paddingLeft: 8 + category.level * 16 }}
            >
              <Checkbox
                checked={selected}
                onCheckedChange={(checked) => onChange(checked ? category : undefined)}
              />
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
                title={category.path}
                onClick={() => onChange(category)}
              >
                <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{category.name}</span>
              </button>
            </div>
          );
        })}

        {!options.length && (
          <div className="px-2 py-4 text-sm text-muted-foreground">No categories found.</div>
        )}
      </div>

      <div className="flex items-center justify-between border-t px-2 py-2 text-xs text-muted-foreground">
        <span>{selectedCount} selected</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={!value}
          onClick={() => onChange(undefined)}
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
