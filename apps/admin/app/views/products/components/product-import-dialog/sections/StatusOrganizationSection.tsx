import type { ProductImportProductDraft } from '@/app/features/product-import/api/product-import.api';
import {
  CheckboxField,
  TextareaField,
  TextInput,
} from '@/app/views/products/components/ProductImportFields';
import { CategoryTreePicker } from '@/app/views/products/components/product-import-dialog/CategoryTreePicker';
import type { CategoryOption } from '@/app/views/products/components/product-import-item-utils';
import { Badge } from '@/app/components/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Check } from 'lucide-react';

type NamedEntity = {
  id: string;
  name: string;
};

export function StatusOrganizationSection({
  product,
  categorySelectionError,
  categoryOptions,
  categoryQuery,
  showCategoryPicker,
  brands,
  filteredBrands,
  brandQuery,
  showBrandPicker,
  brandSelectValue,
  tags,
  filteredTags,
  tagQuery,
  showTagPicker,
  tagsText,
  currentTagNames,
  onProductChange,
  onCategoryQueryChange,
  onShowCategoryPickerChange,
  onBrandQueryChange,
  onShowBrandPickerChange,
  onTagQueryChange,
  onShowTagPickerChange,
  onTagsTextChange,
  onToggleTag,
}: {
  product: ProductImportProductDraft;
  categorySelectionError?: string;
  categoryOptions: CategoryOption[];
  categoryQuery: string;
  showCategoryPicker: boolean;
  brands: NamedEntity[];
  filteredBrands: NamedEntity[];
  brandQuery: string;
  showBrandPicker: boolean;
  brandSelectValue: string;
  tags: NamedEntity[];
  filteredTags: NamedEntity[];
  tagQuery: string;
  showTagPicker: boolean;
  tagsText: string;
  currentTagNames: string[];
  onProductChange: <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => void;
  onCategoryQueryChange: (query: string) => void;
  onShowCategoryPickerChange: (show: boolean) => void;
  onBrandQueryChange: (query: string) => void;
  onShowBrandPickerChange: (show: boolean) => void;
  onTagQueryChange: (query: string) => void;
  onShowTagPickerChange: (show: boolean) => void;
  onTagsTextChange: (value: string) => void;
  onToggleTag: (tagId: string, tagName: string) => void;
}) {
  return (
    <div className="min-w-0 space-y-4">
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Status &amp; Visibility</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex-1 space-y-2">
            <Label>Status</Label>
            <Select
              value={product.status ?? 'ACTIVE'}
              onValueChange={(value) =>
                onProductChange('status', value as ProductImportProductDraft['status'])
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <CheckboxField
            className="flex-1"
            label="Featured Product"
            checked={product.is_featured ?? false}
            onChange={(checked) => onProductChange('is_featured', checked)}
          />
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Organization</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Category source</Label>
            <Select
              value={showCategoryPicker ? 'existing' : 'mapped'}
              onValueChange={(value) => {
                const useExistingCategory = value === 'existing';
                onShowCategoryPickerChange(useExistingCategory);
                if (!useExistingCategory) {
                  onProductChange('category_id', '');
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mapped">Use mapped category path</SelectItem>
                <SelectItem value="existing">Choose existing category</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {showCategoryPicker && (
            <div
              className="space-y-2"
              data-validation-field="category_id"
              data-invalid={Boolean(categorySelectionError) || undefined}
            >
              <Label>Existing categories</Label>
              <CategoryTreePicker
                options={categoryOptions}
                value={product.category_id}
                query={categoryQuery}
                onQueryChange={onCategoryQueryChange}
                onChange={(category) => {
                  onProductChange('category_id', category?.id ?? '');
                }}
              />
              {categorySelectionError && (
                <p className="text-xs text-red-500">{categorySelectionError}</p>
              )}
            </div>
          )}
          <TextInput
            label="Category  *"
            value={product.category_path ?? ''}
            placeholder="Parent > Child"
            onChange={(value) => {
              onProductChange('category_id', '');
              onShowCategoryPickerChange(false);
              onProductChange('category_path', value);
            }}
          />
          <div className="space-y-2">
            <Label>Brand source</Label>
            <Select
              value={showBrandPicker ? 'existing' : 'mapped'}
              onValueChange={(value) => {
                const useExistingBrand = value === 'existing';
                onShowBrandPickerChange(useExistingBrand);
                if (!useExistingBrand) {
                  onProductChange('brand_id', '');
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mapped">Use mapped brand</SelectItem>
                <SelectItem value="existing">Choose existing brand</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {showBrandPicker && (
            <div className="space-y-2">
              <Label>Existing brands</Label>
              <Input
                value={brandQuery}
                placeholder="Search brands..."
                onChange={(event) => onBrandQueryChange(event.target.value)}
              />
              {brandQuery.trim() && (
                <div className="max-h-48 overflow-y-auto rounded-md border bg-background p-1">
                  {filteredBrands.slice(0, 8).map((brand) => (
                    <button
                      key={brand.id}
                      type="button"
                      className="flex w-full items-center rounded-sm px-2 py-2 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        onProductChange('brand_id', brand.id);
                        onProductChange('brand_name', brand.name);
                        onBrandQueryChange('');
                      }}
                    >
                      <span className="truncate">{brand.name}</span>
                    </button>
                  ))}
                  {!filteredBrands.length && (
                    <div className="px-2 py-3 text-sm text-muted-foreground">No brands found.</div>
                  )}
                </div>
              )}
              <Select
                value={brandSelectValue}
                onValueChange={(value) => {
                  if (value === '__custom__') return;
                  if (value === '__none__') {
                    onProductChange('brand_id', '');
                    onProductChange('brand_name', '');
                    return;
                  }
                  const brand = brands.find((item) => item.name === value);
                  onProductChange('brand_id', brand?.id ?? '');
                  onProductChange('brand_name', brand?.name ?? '');
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select existing brand" />
                </SelectTrigger>
                <SelectContent className="max-h-64 w-(--radix-select-trigger-width) max-w-[calc(100vw-2.5rem)]">
                  <SelectItem value="__custom__">Keep current brand</SelectItem>
                  <SelectItem value="__none__">No brand</SelectItem>
                  {filteredBrands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.name} className="min-w-0">
                      <span className="block max-w-full truncate">{brand.name}</span>
                    </SelectItem>
                  ))}
                  {!filteredBrands.length && (
                    <div className="px-2 py-3 text-sm text-muted-foreground">No brands found.</div>
                  )}
                </SelectContent>
              </Select>
            </div>
          )}
          <TextInput
            label="Brand"
            value={product.brand_name ?? ''}
            onChange={(value) => {
              onProductChange('brand_id', '');
              onShowBrandPickerChange(false);
              onProductChange('brand_name', value);
            }}
          />
          <div className="space-y-2">
            <Label>Tag source</Label>
            <Select
              value={showTagPicker ? 'existing' : 'mapped'}
              onValueChange={(value) => {
                const useExistingTags = value === 'existing';
                onShowTagPickerChange(useExistingTags);
                if (!useExistingTags) {
                  onProductChange('tag_ids', []);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mapped">Use mapped tags</SelectItem>
                <SelectItem value="existing">Choose existing tags</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <TextareaField
            label="Tags"
            value={tagsText}
            rows={4}
            placeholder="Comma separated tags"
            onChange={(value) => {
              onProductChange('tag_ids', []);
              onShowTagPickerChange(false);
              onTagsTextChange(value);
            }}
          />
          {showTagPicker && tags.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Existing tags</Label>
              <Input
                value={tagQuery}
                placeholder="Search tags..."
                onChange={(event) => onTagQueryChange(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Suggested existing tags. Click a tag to add or remove it from this draft. Showing up
                to 30 matches.
              </p>
              <div className="flex flex-wrap gap-2">
                {filteredTags.slice(0, 30).map((tag) => {
                  const selected =
                    product.tag_ids?.includes(tag.id) ||
                    currentTagNames.some(
                      (currentTag) => currentTag.toLowerCase() === tag.name.toLowerCase(),
                    );

                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => onToggleTag(tag.id, tag.name)}
                      className="rounded-full"
                      title={selected ? `Remove ${tag.name}` : `Add ${tag.name}`}
                    >
                      <Badge
                        variant={selected ? 'default' : 'outline'}
                        className="cursor-pointer gap-1"
                      >
                        {selected && <Check className="h-3 w-3" />}
                        {tag.name}
                      </Badge>
                    </button>
                  );
                })}
                {!filteredTags.length && (
                  <div className="text-sm text-muted-foreground">No tags found.</div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
