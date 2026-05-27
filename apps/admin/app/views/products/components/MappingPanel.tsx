import { ProductImportColumnMapping } from '@/app/features/product-import/api/product-import.api';
import { MAPPING_FIELDS } from '@/app/views/products/types/mapping-fields';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { RotateCcw } from 'lucide-react';

export function MappingPanel({
  headers,
  mapping,
  isPending,
  onChange,
  onApply,
}: {
  headers: string[];
  mapping: ProductImportColumnMapping;
  isPending: boolean;
  onChange: (mapping: ProductImportColumnMapping) => void;
  onApply: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Column mapping</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          {MAPPING_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <Label className="text-xs">{field.label}</Label>
              <Select
                value={mapping[field.key] || '__none__'}
                onValueChange={(value) =>
                  onChange({ ...mapping, [field.key]: value === '__none__' ? undefined : value })
                }
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Not mapped" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Not mapped</SelectItem>
                  {headers.map((header) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button onClick={onApply} disabled={isPending}>
            Apply mapping
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onChange({})}
            disabled={isPending || Object.keys(mapping).length === 0}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Clear mapping
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
