import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';
import { NumberField } from '@/app/views/products/components/ProductImportFields';
import type { ProductImportPricingErrors } from '@/app/views/products/components/product-import-item-validation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';

export function PricingSection({
  product,
  errors,
  onProductChange,
}: {
  product: ProductImportProductDraft;
  errors: ProductImportPricingErrors;
  onProductChange: <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Pricing</CardTitle>
        <CardDescription>Manage the product pricing and costs.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div data-validation-field="base_price">
          <NumberField
            label="Base Price *"
            value={product.base_price}
            error={errors.base_price}
            onChange={(value) => onProductChange('base_price', value)}
          />
        </div>
        <div data-validation-field="sale_price">
          <NumberField
            label="Sale Price"
            value={product.sale_price}
            error={errors.sale_price}
            onChange={(value) => onProductChange('sale_price', value)}
          />
        </div>
        <div data-validation-field="wholesale_price">
          <NumberField
            label="Wholesale Price"
            value={product.wholesale_price}
            error={errors.wholesale_price}
            onChange={(value) => onProductChange('wholesale_price', value)}
          />
        </div>
        <div data-validation-field="cost_price">
          <NumberField
            label="Cost Price"
            value={product.cost_price}
            error={errors.cost_price}
            onChange={(value) => onProductChange('cost_price', value)}
          />
        </div>
      </CardContent>
    </Card>
  );
}
