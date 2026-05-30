import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';
import { CheckboxField, NumberField } from '@/app/views/products/components/ProductImportFields';
import type { ProductImportShippingErrors } from '@/app/views/products/components/product-import-item-validation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';

export function ShippingSection({
  product,
  errors,
  requiresMeasuredShipping,
  onProductChange,
}: {
  product: ProductImportProductDraft;
  errors: ProductImportShippingErrors;
  requiresMeasuredShipping: boolean;
  onProductChange: <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Shipping</CardTitle>
        <CardDescription>Shipping attributes used for UK delivery rules.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <CheckboxField
          label="Physical product"
          checked={product.is_physical ?? true}
          onChange={(checked) => onProductChange('is_physical', checked)}
        />
        {(product.is_physical ?? true) && (
          <>
            <CheckboxField
              label="Liquid"
              checked={product.is_liquid ?? false}
              onChange={(checked) => onProductChange('is_liquid', checked)}
            />
            <CheckboxField
              label="Big size"
              checked={product.is_big_size ?? false}
              onChange={(checked) => onProductChange('is_big_size', checked)}
            />
            <CheckboxField
              label="Flammable"
              checked={product.is_flammable ?? false}
              onChange={(checked) => onProductChange('is_flammable', checked)}
            />
            <CheckboxField
              label="No free shipping"
              checked={product.no_free_shipping ?? false}
              onChange={(checked) => onProductChange('no_free_shipping', checked)}
            />

            {requiresMeasuredShipping && (
              <>
                <div data-validation-field="weight">
                  <NumberField
                    label="Weight (kg)"
                    value={product.weight}
                    suffix="kg"
                    error={errors.weight}
                    onChange={(value) => onProductChange('weight', value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div data-validation-field="length">
                    <NumberField
                      label="Length (cm)"
                      value={product.length}
                      suffix="cm"
                      error={errors.length}
                      onChange={(value) => onProductChange('length', value)}
                    />
                  </div>
                  <div data-validation-field="width">
                    <NumberField
                      label="Width (cm)"
                      value={product.width}
                      suffix="cm"
                      error={errors.width}
                      onChange={(value) => onProductChange('width', value)}
                    />
                  </div>
                  <div data-validation-field="height">
                    <NumberField
                      label="Height (cm)"
                      value={product.height}
                      suffix="cm"
                      error={errors.height}
                      onChange={(value) => onProductChange('height', value)}
                    />
                  </div>
                </div>
                <div className="space-y-2" data-validation-field="parcel_type">
                  <Label data-invalid={!!errors.parcel_type || undefined}>Parcel Type</Label>
                  <Select
                    value={product.parcel_type ?? '__none__'}
                    onValueChange={(value) =>
                      onProductChange(
                        'parcel_type',
                        value === '__none__'
                          ? undefined
                          : (value as ProductImportProductDraft['parcel_type']),
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select parcel type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">Not set</SelectItem>
                      <SelectItem value="LETTER">Letter</SelectItem>
                      <SelectItem value="LARGE_LETTER">Large letter</SelectItem>
                      <SelectItem value="SMALL_PARCEL">Small parcel</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.parcel_type && (
                    <p className="text-xs text-red-500">{errors.parcel_type}</p>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
