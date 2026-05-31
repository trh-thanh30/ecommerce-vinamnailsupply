import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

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
  mode: 'create_only' | 'upsert' | 'skip_existing';
  createMissingBrand: boolean;
  createMissingCategory: boolean;
  defaultTaxCategoryId: string;
  taxCategories: Array<{ id: string; name: string; code?: string; rate?: number | string }>;
  onModeChange: (mode: 'create_only' | 'upsert' | 'skip_existing') => void;
  onCreateMissingBrandChange: (value: boolean) => void;
  onCreateMissingCategoryChange: (value: boolean) => void;
  onDefaultTaxCategoryChange: (value: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Commit options</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-[minmax(0,23rem)_minmax(0,23rem)_1fr] lg:items-end">
        <div className="space-y-1.5">
          <Label className="text-xs">Duplicate handling</Label>
          <Select value={mode} onValueChange={onModeChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="create_only">Create only</SelectItem>
              <SelectItem value="upsert">Update existing</SelectItem>
              <SelectItem value="skip_existing">Skip existing</SelectItem>
            </SelectContent>
          </Select>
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
