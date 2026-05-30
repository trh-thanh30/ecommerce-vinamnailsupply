import type {
  ProductImportDraftItem,
  ProductImportVariantDraft,
} from '@/app/features/product-import/api/product-import.api';
import { attributesToText, textToAttributes } from '@/app/utils/helper';
import {
  NumberField,
  TextareaField,
  TextInput,
} from '@/app/views/products/components/ProductImportFields';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Label } from '@repo/ui/label';
import { Plus, Trash2 } from 'lucide-react';

export function VariantsSection({
  item,
  variants,
  onVariantsChange,
  onVariantChange,
}: {
  item: ProductImportDraftItem;
  variants: ProductImportVariantDraft[];
  onVariantsChange: (
    updater: (current: ProductImportVariantDraft[]) => ProductImportVariantDraft[],
  ) => void;
  onVariantChange: <K extends keyof ProductImportVariantDraft>(
    index: number,
    key: K,
    value: ProductImportVariantDraft[K],
  ) => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle>Variants</CardTitle>
          <CardDescription>Review variant rows before committing the import.</CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full sm:w-auto"
          onClick={() =>
            onVariantsChange((current) => [
              ...current,
              {
                key: `manual_${Date.now()}`,
                row_number: item.row_numbers[0] ?? 0,
                name: '',
                attributes: {},
                is_active: true,
              },
            ])
          }
        >
          <Plus className="mr-2 h-4 w-4" />
          Add variant
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {variants.length === 0 ? (
          <div className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
            No variants for this product.
          </div>
        ) : (
          variants.map((variant, index) => (
            <div key={variant.key} className="rounded-md border p-4">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="text-sm font-medium">Variant {index + 1}</div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    onVariantsChange((current) =>
                      current.filter((_, variantIndex) => variantIndex !== index),
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <TextInput
                  label="Name"
                  value={variant.name}
                  onChange={(value) => onVariantChange(index, 'name', value)}
                />
                <TextInput
                  label="SKU"
                  value={variant.sku ?? ''}
                  placeholder="Auto-generated if empty"
                  onChange={(value) => onVariantChange(index, 'sku', value || undefined)}
                />
                <NumberField
                  label="Price"
                  value={variant.price}
                  onChange={(value) => onVariantChange(index, 'price', value)}
                />
                <NumberField
                  label="Quantity"
                  value={variant.quantity}
                  allowDecimals={false}
                  onChange={(value) => onVariantChange(index, 'quantity', value)}
                />
                <TextInput
                  label="Image URL"
                  value={variant.image_url ?? ''}
                  onChange={(value) => onVariantChange(index, 'image_url', value || undefined)}
                />
                <div className="space-y-2">
                  <Label>Active</Label>
                  <label className="flex h-9 items-center justify-between gap-3 rounded-md border px-3 text-sm">
                    <span className="text-sm text-muted-foreground">
                      {variant.is_active ? 'Enabled' : 'Disabled'}
                    </span>
                    <Checkbox
                      checked={variant.is_active}
                      className="h-4 w-4"
                      onCheckedChange={(checked) =>
                        onVariantChange(index, 'is_active', Boolean(checked))
                      }
                    />
                  </label>
                </div>
              </div>
              <TextareaField
                className="mt-4"
                label="Options"
                value={attributesToText(variant.attributes)}
                rows={3}
                placeholder="Color: Red&#10;Size: M"
                onChange={(value) => onVariantChange(index, 'attributes', textToAttributes(value))}
              />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
