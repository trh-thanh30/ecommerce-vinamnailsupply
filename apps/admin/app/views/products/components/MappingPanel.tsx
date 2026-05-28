import { ProductImportColumnMapping } from '@/app/features/product-import/api/product-import.api';
import { MAPPING_FIELDS } from '@/app/views/products/types/mapping-fields';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

export function MappingPanel({
  headers,
  mapping,
  onChange,
}: {
  headers: string[];
  mapping: ProductImportColumnMapping;
  onChange: (mapping: ProductImportColumnMapping) => void;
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
      </CardContent>
    </Card>
  );
}
