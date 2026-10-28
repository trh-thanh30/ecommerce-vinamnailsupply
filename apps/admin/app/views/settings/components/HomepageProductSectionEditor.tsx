'use client';

import { CategorySelect } from '@/app/features/categories/components/CategorySelect';
import { type HomepageSectionsSettingFormValues } from '@/app/schema/settings.schema';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderTree, LockKeyhole, Trash2 } from 'lucide-react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Field } from './StorefrontFormField';
import { HomepageSectionProductPreview } from './HomepageSectionProductPreview';
import { fieldError } from './storefront-setting-form.utils';

type HomepageSection = HomepageSectionsSettingFormValues['homepage_product_sections'][number];

const ALGORITHM_LABELS = {
  LATEST_PRODUCTS: 'Newest products first',
  MOST_VIEWED: 'Highest view count first',
  BEST_SELLERS: 'Highest sold count first',
  NONE: 'Manual or category products',
} as const;

interface HomepageProductSectionEditorProps {
  form: UseFormReturn<HomepageSectionsSettingFormValues>;
  section: HomepageSection;
  persistedSection?: HomepageSection;
  index: number;
  sectionCount: number;
  disabled: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
}

export function HomepageProductSectionEditor({
  form,
  section,
  persistedSection,
  index,
  sectionCount,
  disabled,
  onMove,
  onRemove,
}: HomepageProductSectionEditorProps) {
  const isCustom = section.fallback_strategy === 'NONE';
  const titlePath = `homepage_product_sections.${index}.title` as const;
  const limitPath = `homepage_product_sections.${index}.product_limit` as const;
  const activePath = `homepage_product_sections.${index}.is_active` as const;
  const productIdsPath = `homepage_product_sections.${index}.pinned_product_ids` as const;
  const excludedProductIdsPath = `homepage_product_sections.${index}.excluded_product_ids` as const;
  const modePath = `homepage_product_sections.${index}.selection_mode` as const;
  const categoryPath = `homepage_product_sections.${index}.category_id` as const;
  const categorySortPath = `homepage_product_sections.${index}.category_sort` as const;
  const descendantsPath = `homepage_product_sections.${index}.include_descendants` as const;
  const excludedProductIds = form.watch(excludedProductIdsPath);

  return (
    <fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
      <input type="hidden" {...form.register(`homepage_product_sections.${index}.id`)} />
      <input
        type="hidden"
        {...form.register(`homepage_product_sections.${index}.fallback_strategy`)}
      />

      <div className="mb-5 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="gap-1.5 font-normal">
            {isCustom ? <FolderTree className="h-3 w-3" /> : <LockKeyhole className="h-3 w-3" />}
            {isCustom ? 'Custom section' : 'System section · Hide instead of delete'}
          </Badge>
          <p className="text-sm text-muted-foreground">
            {isCustom
              ? 'Choose products manually or from a category.'
              : ALGORITHM_LABELS[section.fallback_strategy]}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
            aria-label={`Move ${section.title} up`}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={index === sectionCount - 1}
            onClick={() => onMove(index, index + 1)}
            aria-label={`Move ${section.title} down`}
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
          {section.is_active ? (
            <Eye className="mx-2 h-4 w-4 text-emerald-600" aria-label="Visible" />
          ) : (
            <EyeOff className="mx-2 h-4 w-4 text-muted-foreground" aria-label="Hidden" />
          )}
          {isCustom && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="text-destructive hover:text-destructive"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${section.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-4 rounded-xl border bg-muted/20 p-4">
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Section name" error={fieldError(form, titlePath)}>
              <Input className="h-10" maxLength={80} {...form.register(titlePath)} />
            </Field>
            <Field label="Products shown" error={fieldError(form, limitPath)}>
              <Input
                className="h-10"
                type="number"
                min={1}
                max={60}
                {...form.register(limitPath, { valueAsNumber: true })}
              />
            </Field>
            <Controller
              control={form.control}
              name={modePath}
              render={({ field }) => (
                <Field label="Product source">
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {!isCustom && (
                        <SelectItem value="DEFAULT_ALGORITHM">Default algorithm</SelectItem>
                      )}
                      <SelectItem value="MANUAL">Manual selection</SelectItem>
                      <SelectItem value="CATEGORY">Category products</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name={activePath}
              render={({ field }) => (
                <Field label="Visibility">
                  <label className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-lg border bg-background px-3 text-sm font-medium">
                    Show on homepage
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(value) => field.onChange(Boolean(value))}
                    />
                  </label>
                </Field>
              )}
            />
          </div>

          {section.selection_mode === 'CATEGORY' && (
            <div className="grid gap-4 border-t pt-4 lg:grid-cols-[minmax(16rem,1.4fr)_minmax(12rem,1fr)_minmax(16rem,1.2fr)] lg:items-end">
              <div className="flex items-start gap-3 lg:col-span-3">
                <span className="rounded-lg bg-primary/10 p-2 text-primary">
                  <FolderTree className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">Automatic category products</p>
                  <p className="text-xs text-muted-foreground">
                    The category fills spaces left after manually pinned products.
                  </p>
                </div>
              </div>
              <Controller
                control={form.control}
                name={categoryPath}
                render={({ field }) => (
                  <Field label="Category" error={fieldError(form, categoryPath)}>
                    <CategorySelect
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Select an active category"
                      disabled={disabled}
                      activeOnly
                      aria-invalid={Boolean(fieldError(form, categoryPath))}
                    />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name={categorySortPath}
                render={({ field }) => (
                  <Field label="Product order">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LATEST">Newest first</SelectItem>
                        <SelectItem value="MOST_VIEWED">Most viewed first</SelectItem>
                        <SelectItem value="BEST_SELLERS">Best selling first</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name={descendantsPath}
                render={({ field }) => (
                  <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg border bg-background px-3 py-2">
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(value) => field.onChange(Boolean(value))}
                    />
                    <span>
                      <span className="block text-sm font-medium">Include subcategories</span>
                      <span className="block text-[11px] text-muted-foreground">
                        Include products assigned to all descendant categories.
                      </span>
                    </span>
                  </label>
                )}
              />
            </div>
          )}
        </div>

        <Controller
          control={form.control}
          name={productIdsPath}
          render={({ field }) => (
            <HomepageSectionProductPreview
              selectionMode={section.selection_mode}
              fallbackStrategy={section.fallback_strategy}
              categoryId={section.category_id}
              categorySort={section.category_sort}
              includeDescendants={section.include_descendants}
              productLimit={section.product_limit}
              pinnedProductIds={field.value}
              persistedPinnedProductIds={persistedSection?.pinned_product_ids ?? []}
              onPinnedProductIdsChange={field.onChange}
              excludedProductIds={excludedProductIds}
              persistedExcludedProductIds={persistedSection?.excluded_product_ids ?? []}
              onExcludedProductIdsChange={(ids) =>
                form.setValue(excludedProductIdsPath, ids, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              disabled={disabled}
            />
          )}
        />
      </div>
    </fieldset>
  );
}
