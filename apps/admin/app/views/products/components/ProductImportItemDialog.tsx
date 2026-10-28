'use client';

import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { useBrands } from '@/app/features/brands/hooks/use-brands';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import type {
  ProductImportDraftItem,
  ProductImportProductDraft,
  ProductImportVariantDraft,
} from '@/app/features/product-import/api/product-import.api';
import { useTags } from '@/app/features/tags/hooks/use-tags';
import { splitLines, splitList } from '@/app/utils/helper';
import {
  flattenCategoryTree,
  scrollToValidationField,
} from '@/app/views/products/components/product-import-item-utils';
import {
  getFirstValidationField,
  getInventoryValidationErrors,
  getPricingValidationErrors,
  getShippingValidationErrors,
} from '@/app/views/products/components/product-import-item-validation';
import { GeneralInformationSection } from '@/app/views/products/components/product-import-dialog/sections/GeneralInformationSection';
import { InventorySection } from '@/app/views/products/components/product-import-dialog/sections/InventorySection';
import { MediaSection } from '@/app/views/products/components/product-import-dialog/sections/MediaSection';
import { PricingSection } from '@/app/views/products/components/product-import-dialog/sections/PricingSection';
import { ShippingSection } from '@/app/views/products/components/product-import-dialog/sections/ShippingSection';
import { StatusOrganizationSection } from '@/app/views/products/components/product-import-dialog/sections/StatusOrganizationSection';
import { VariantsSection } from '@/app/views/products/components/product-import-dialog/sections/VariantsSection';
import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Loader2 } from 'lucide-react';
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';

export function ProductImportItemDialog({
  item,
  isOpen,
  isSaving,
  onOpenChange,
  onSave,
}: {
  item: ProductImportDraftItem | null;
  isOpen: boolean;
  isSaving: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    itemKey: string,
    product: Partial<ProductImportProductDraft>,
    variants: ProductImportVariantDraft[],
  ) => void;
}) {
  const [product, setProduct] = useState<ProductImportProductDraft | null>(null);
  const [variants, setVariants] = useState<ProductImportVariantDraft[]>([]);
  const [imagesText, setImagesText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const dialogBodyRef = useRef<HTMLDivElement | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement | null>(null);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [brandQuery, setBrandQuery] = useState('');
  const [showBrandPicker, setShowBrandPicker] = useState(false);
  const [tagQuery, setTagQuery] = useState('');
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [showValidationErrors, setShowValidationErrors] = useState(false);
  const { data: categoryTree = [] } = useCategoryTree();
  const { data: brandPage } = useBrands({ limit: 1000 });
  const { data: tagPage } = useTags({ limit: 1000 });
  const uploadImage = useUploadAsset({ showSuccessToast: false });
  const categoryOptions = useMemo(() => flattenCategoryTree(categoryTree), [categoryTree]);
  const brands = useMemo(() => brandPage?.data ?? [], [brandPage]);
  const tags = useMemo(() => tagPage?.data ?? [], [tagPage]);
  const filteredCategoryOptions = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    if (!query) return categoryOptions;
    return categoryOptions.filter((category) => category.path.toLowerCase().includes(query));
  }, [categoryOptions, categoryQuery]);
  const filteredBrands = useMemo(() => {
    const query = brandQuery.trim().toLowerCase();
    if (!query) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(query));
  }, [brands, brandQuery]);
  const filteredTags = useMemo(() => {
    const query = tagQuery.trim().toLowerCase();
    if (!query) return tags;
    return tags.filter((tag) => tag.name.toLowerCase().includes(query));
  }, [tags, tagQuery]);
  const currentTagNames = useMemo(() => splitList(tagsText), [tagsText]);

  useEffect(() => {
    if (!item) return;
    setProduct({ ...item.product });
    setVariants(
      item.variants.map((variant) => ({ ...variant, attributes: { ...variant.attributes } })),
    );
    setImagesText(item.product.images.join('\n'));
    setTagsText(item.product.tags.join(', '));
    setShowCategoryPicker(Boolean(item.product.category_id));
    setShowBrandPicker(Boolean(item.product.brand_id));
    setShowTagPicker(Boolean(item.product.tag_ids?.length));
    setShowValidationErrors(false);
  }, [item]);

  if (!item || !product) return null;

  const requiresMeasuredShipping =
    (product.is_physical ?? true) &&
    (Boolean(product.is_liquid) || Boolean(product.is_big_size) || Boolean(product.is_flammable));

  const updateProduct = <K extends keyof ProductImportProductDraft>(
    key: K,
    value: ProductImportProductDraft[K],
  ) => {
    setProduct((current) => (current ? { ...current, [key]: value } : current));
  };

  const updateVariant = <K extends keyof ProductImportVariantDraft>(
    index: number,
    key: K,
    value: ProductImportVariantDraft[K],
  ) => {
    setVariants((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [key]: value } : variant,
      ),
    );
  };

  const handleSave = () => {
    if (hasFormValidationErrors) {
      setShowValidationErrors(true);
      const firstInvalidField = categorySelectionError
        ? 'category_id'
        : getFirstValidationField(pricingErrors, inventoryErrors, shippingErrors);
      window.requestAnimationFrame(() => {
        scrollToValidationField(dialogBodyRef.current, firstInvalidField);
      });
      return;
    }

    const tagNames = splitList(tagsText);
    const tagNameSet = new Set(tagNames.map((tagName) => tagName.toLowerCase()));
    const tagIds = (product.tag_ids ?? []).filter((tagId) => {
      const tag = tags.find((item) => item.id === tagId);
      return tag ? tagNameSet.has(tag.name.toLowerCase()) : false;
    });

    onSave(
      item.key,
      {
        ...product,
        images: splitLines(imagesText),
        tag_ids: tagIds,
        tags: tagNames,
      },
      variants,
    );
  };

  const toggleTag = (tagId: string, tagName: string) => {
    const normalizedTagName = tagName.trim();
    if (!normalizedTagName) return;

    const exists = currentTagNames.some(
      (currentTag) => currentTag.toLowerCase() === normalizedTagName.toLowerCase(),
    );
    const nextTags = exists
      ? currentTagNames.filter(
          (currentTag) => currentTag.toLowerCase() !== normalizedTagName.toLowerCase(),
        )
      : [...currentTagNames, normalizedTagName];

    updateProduct(
      'tag_ids',
      exists
        ? product.tag_ids?.filter((currentTagId) => currentTagId !== tagId)
        : Array.from(new Set([...(product.tag_ids ?? []), tagId])),
    );
    setTagsText(nextTags.join(', '));
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;

    const uploadResults = await Promise.allSettled(
      files.map(async (file) => {
        const uploaded = await uploadImage.mutateAsync({
          file,
          params: { type: 'IMAGE', folder: 'product-import' },
        });
        return uploaded.data?.url;
      }),
    );
    const nextUrls = uploadResults
      .filter((result): result is PromiseFulfilledResult<string | undefined> => {
        return result.status === 'fulfilled';
      })
      .map((result) => result.value)
      .filter((url): url is string => Boolean(url));
    if (!nextUrls.length) return;

    setImagesText((current) => {
      const merged = [...splitLines(current), ...nextUrls];
      return Array.from(new Set(merged)).join('\n');
    });
  };

  const removeImage = (index: number) => {
    setImagesText((current) =>
      splitLines(current)
        .filter((_, itemIndex) => itemIndex !== index)
        .join('\n'),
    );
  };

  const brandSelectValue = brands.some((brand) => brand.name === product.brand_name)
    ? (product.brand_name ?? '__custom__')
    : '__custom__';
  const shippingErrors = getShippingValidationErrors(product);
  const inventoryErrors = getInventoryValidationErrors(product);
  const pricingErrors = getPricingValidationErrors(product);
  const hasShippingValidationErrors = Object.values(shippingErrors).some(Boolean);
  const hasInventoryValidationErrors = Object.values(inventoryErrors).some(Boolean);
  const hasPricingValidationErrors = Object.values(pricingErrors).some(Boolean);
  const categorySelectionError =
    showCategoryPicker && !product.category_id ? 'Please select an existing category.' : undefined;
  const hasFormValidationErrors =
    Boolean(categorySelectionError) ||
    hasShippingValidationErrors ||
    hasInventoryValidationErrors ||
    hasPricingValidationErrors;
  const visibleShippingErrors = showValidationErrors ? shippingErrors : {};
  const visibleInventoryErrors = showValidationErrors ? inventoryErrors : {};
  const visiblePricingErrors = showValidationErrors ? pricingErrors : {};

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col overflow-hidden rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-7xl sm:rounded-lg">
        <DialogHeader className="shrink-0 border-b bg-background px-5 pb-4 pt-6 pr-12 text-left">
          <DialogTitle>Edit import product</DialogTitle>
        </DialogHeader>

        <div ref={dialogBodyRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="min-w-0 space-y-6">
              <GeneralInformationSection product={product} onProductChange={updateProduct} />
              <PricingSection
                product={product}
                errors={visiblePricingErrors}
                onProductChange={updateProduct}
              />
              <MediaSection
                imagesText={imagesText}
                isUploading={uploadImage.isPending}
                mediaFileInputRef={mediaFileInputRef}
                onImagesTextChange={setImagesText}
                onImageUpload={handleImageUpload}
                onRemoveImage={removeImage}
              />
              <VariantsSection
                item={item}
                variants={variants}
                onVariantsChange={setVariants}
                onVariantChange={updateVariant}
              />
            </div>

            <div className="min-w-0 space-y-6">
              <StatusOrganizationSection
                product={product}
                categorySelectionError={showValidationErrors ? categorySelectionError : undefined}
                categoryOptions={filteredCategoryOptions}
                categoryQuery={categoryQuery}
                showCategoryPicker={showCategoryPicker}
                brands={brands}
                filteredBrands={filteredBrands}
                brandQuery={brandQuery}
                showBrandPicker={showBrandPicker}
                brandSelectValue={brandSelectValue}
                tags={tags}
                filteredTags={filteredTags}
                tagQuery={tagQuery}
                showTagPicker={showTagPicker}
                tagsText={tagsText}
                currentTagNames={currentTagNames}
                onProductChange={updateProduct}
                onCategoryQueryChange={setCategoryQuery}
                onShowCategoryPickerChange={setShowCategoryPicker}
                onBrandQueryChange={setBrandQuery}
                onShowBrandPickerChange={setShowBrandPicker}
                onTagQueryChange={setTagQuery}
                onShowTagPickerChange={setShowTagPicker}
                onTagsTextChange={setTagsText}
                onToggleTag={toggleTag}
              />
              <InventorySection
                product={product}
                errors={visibleInventoryErrors}
                onProductChange={updateProduct}
              />
              <ShippingSection
                product={product}
                errors={visibleShippingErrors}
                requiresMeasuredShipping={requiresMeasuredShipping}
                onProductChange={updateProduct}
              />
            </div>
          </div>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSave} disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save draft
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
