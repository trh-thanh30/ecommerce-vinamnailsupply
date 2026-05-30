import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';
import { TextInput } from '@/app/views/products/components/ProductImportFields';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import dynamic from 'next/dynamic';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse rounded-md bg-muted" />,
});

export function GeneralInformationSection({
  product,
  onProductChange,
}: {
  product: ProductImportProductDraft;
  onProductChange: <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => void;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>General Information</CardTitle>
        <CardDescription>Review the product fields parsed from the import file.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Product Name *</Label>
            <Input
              value={product.name}
              onChange={(event) => onProductChange('name', event.target.value)}
            />
          </div>
          <TextInput
            label="SKU"
            value={product.sku ?? ''}
            placeholder="Auto-generated if empty"
            onChange={(value) => onProductChange('sku', value || undefined)}
          />
          <TextInput
            label="Barcode (GTIN/EAN/UPC)"
            value={product.barcode ?? ''}
            onChange={(value) => onProductChange('barcode', value || undefined)}
          />
          <TextInput
            label="Slug"
            value={product.slug ?? ''}
            onChange={(value) => onProductChange('slug', value || undefined)}
          />
        </div>
        <div className="space-y-2">
          <Label>Short Description</Label>
          <RichTextEditor
            value={product.short_desc ?? ''}
            onChange={(value) => onProductChange('short_desc', value || undefined)}
            placeholder="A brief summary of the product..."
            minHeight={120}
          />
        </div>
        <div className="space-y-2">
          <Label>Full Description</Label>
          <RichTextEditor
            value={product.description ?? ''}
            onChange={(value) => onProductChange('description', value || undefined)}
            placeholder="Describe your product in detail..."
            minHeight={300}
          />
        </div>
      </CardContent>
    </Card>
  );
}
