import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';
import { CheckboxField, NumberField } from '@/app/views/products/components/ProductImportFields';
import type { ProductImportInventoryErrors } from '@/app/views/products/components/product-import-item-validation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';

export function InventorySection({
  product,
  errors,
  onProductChange,
}: {
  product: ProductImportProductDraft;
  errors: ProductImportInventoryErrors;
  onProductChange: <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Inventory Tracking</CardTitle>
        <CardDescription>Get low stock alerts when quantity hits threshold.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div data-validation-field="quantity">
          <NumberField
            label="Stock Quantity *"
            value={product.quantity}
            allowDecimals={false}
            error={errors.quantity}
            onChange={(value) => onProductChange('quantity', value)}
          />
        </div>
        <div data-validation-field="min_quantity">
          <NumberField
            label="Low Stock Threshold *"
            value={product.min_quantity}
            disabled={product.is_tracking !== true}
            allowDecimals={false}
            error={errors.min_quantity}
            onChange={(value) => onProductChange('min_quantity', value)}
          />
        </div>
        <CheckboxField
          className="md:col-span-2"
          label="Track Inventory Limits"
          checked={product.is_tracking ?? false}
          onChange={(checked) => onProductChange('is_tracking', checked)}
        />
      </CardContent>
    </Card>
  );
}
