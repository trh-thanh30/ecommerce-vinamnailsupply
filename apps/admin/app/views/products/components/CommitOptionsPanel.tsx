import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Label } from '@repo/ui/label';
import { Button } from '@repo/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Check, ChevronDown } from 'lucide-react';

type CommitMode = 'create_only' | 'upsert' | 'skip_existing';

const DUPLICATE_OPTIONS: Array<{ value: CommitMode; label: string }> = [
  { value: 'create_only', label: 'Create only' },
  { value: 'upsert', label: 'Update existing' },
  { value: 'skip_existing', label: 'Skip existing' },
];

function selectedDuplicateOptions(mode: CommitMode) {
  if (mode === 'upsert') return ['create_only', 'upsert'] as CommitMode[];
  if (mode === 'skip_existing') return ['create_only', 'skip_existing'] as CommitMode[];
  return ['create_only'] as CommitMode[];
}

function duplicateLabel(mode: CommitMode) {
  const selected = new Set(selectedDuplicateOptions(mode));
  return DUPLICATE_OPTIONS.filter((option) => selected.has(option.value))
    .map((option) => option.label)
    .join(', ');
}

export function CommitOptionsPanel({
  mode,
  createMissingBrand,
  createMissingCategory,
  defaultTaxCategoryId,
  taxCategories,
  onModeChange,
  onCreateMissingBrandChange,
  onCreateMissingCategoryChange,
  onDefaultTaxCategoryChange,
}: {
  mode: CommitMode;
  createMissingBrand: boolean;
  createMissingCategory: boolean;
  defaultTaxCategoryId: string;
  taxCategories: Array<{ id: string; name: string; code?: string; rate?: number | string }>;
  onModeChange: (mode: CommitMode) => void;
  onCreateMissingBrandChange: (value: boolean) => void;
  onCreateMissingCategoryChange: (value: boolean) => void;
  onDefaultTaxCategoryChange: (value: string) => void;
}) {
  const selectedOptions = new Set(selectedDuplicateOptions(mode));

  function handleDuplicateOptionChange(option: CommitMode) {
    if (option === 'create_only') {
      onModeChange('create_only');
      return;
    }

    if (option === 'upsert') {
      onModeChange(mode === 'upsert' ? 'create_only' : 'upsert');
      return;
    }

    onModeChange(mode === 'skip_existing' ? 'create_only' : 'skip_existing');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Commit options</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-[minmax(0,23rem)_minmax(0,23rem)_1fr] lg:items-end">
        <div className="space-y-1.5">
          <Label className="text-xs">Duplicate handling</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="h-9 w-full justify-between px-3 text-left text-xs font-normal"
              >
                <span className="truncate">{duplicateLabel(mode)}</span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-1">
              {DUPLICATE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-muted"
                  onClick={() => handleDuplicateOptionChange(option.value)}
                >
                  <span className="flex h-4 w-4 items-center justify-center">
                    {selectedOptions.has(option.value) ? <Check className="h-4 w-4" /> : null}
                  </span>
                  <span>{option.label}</span>
                </button>
              ))}
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Default VAT category</Label>
          <Select value={defaultTaxCategoryId} onValueChange={onDefaultTaxCategoryChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select VAT" />
            </SelectTrigger>
            <SelectContent>
              {taxCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                  {category.rate !== undefined && ` (${Number(category.rate)}%)`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:pb-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={createMissingBrand}
              onCheckedChange={(checked) => onCreateMissingBrandChange(Boolean(checked))}
            />
            Create missing brands
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={createMissingCategory}
              onCheckedChange={(checked) => onCreateMissingCategoryChange(Boolean(checked))}
            />
            Create missing categories
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
