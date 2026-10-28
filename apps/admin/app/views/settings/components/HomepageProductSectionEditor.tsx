'use client';

import { CategorySelect } from '@/app/features/categories/components/CategorySelect';
import { type HomepageSectionsSettingFormValues } from '@/app/schema/settings.schema';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@repo/ui/alert-dialog';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { ArrowDown, ArrowUp, FolderTree, LockKeyhole, Trash2 } from 'lucide-react';
import { Switch } from 'radix-ui';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Field } from './StorefrontFormField';
import { HomepageSectionProductPreview } from './HomepageSectionProductPreview';
import { fieldError } from './storefront-setting-form.utils';

type HomepageSection = HomepageSectionsSettingFormValues['homepage_product_sections'][number];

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

      <Controller
        control={form.control}
        name={productIdsPath}
        render={({ field }) => (
          <HomepageSectionProductPreview
            sectionHeading={
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-base font-medium">
                  {isCustom ? (
                    <FolderTree className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            aria-label="System section: hide instead of delete"
                            className="rounded-sm text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <LockKeyhole className="h-4 w-4" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>Hide instead of delete</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                  {isCustom ? 'Custom section' : 'System section'}
                </div>
              </div>
            }
            sectionActions={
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
                {isCustom && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        disabled={disabled}
                        aria-label={`Remove ${section.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this section?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Remove “{section.title || 'Untitled section'}” from the homepage? This
                          change takes effect after you save sections. Products will not be deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={disabled}
                          className="bg-destructive text-white hover:bg-destructive/90"
                          onClick={() => onRemove(index)}
                        >
                          Delete section
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            }
            configuration={
              <div className="space-y-4 py-5">
                <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <Field label="Section name" error={fieldError(form, titlePath)}>
                    <Input className="h-10" maxLength={80} {...form.register(titlePath)} />
                  </Field>
                  <Controller
                    control={form.control}
                    name={limitPath}
                    render={({ field }) => (
                      <Field label="Products shown" error={fieldError(form, limitPath)}>
                        <Input
                          {...field}
                          className="h-10"
                          type="number"
                          min={1}
                          max={60}
                          step={1}
                          onChange={(event) => {
                            const value = event.target.valueAsNumber;
                            field.onChange(
                              Number.isFinite(value)
                                ? Math.min(60, Math.max(1, Math.trunc(value)))
                                : 1,
                            );
                          }}
                        />
                      </Field>
                    )}
                  />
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
                        <label className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-sm border bg-background px-3 text-sm font-normal text-foreground">
                          {field.value ? 'Show on homepage' : 'Hidden from homepage'}
                          <Switch.Root
                            ref={field.ref}
                            name={field.name}
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            onBlur={field.onBlur}
                            disabled={disabled}
                            aria-label="Show section on homepage"
                            className="inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-muted-foreground/25 motion-reduce:transition-none"
                          >
                            <Switch.Thumb className="pointer-events-none block h-4 w-4 rounded-full bg-background transition-[translate] duration-150 data-[state=checked]:translate-x-4.5 data-[state=unchecked]:translate-x-0.5 motion-reduce:transition-none" />
                          </Switch.Root>
                        </label>
                      </Field>
                    )}
                  />
                </div>

                {section.selection_mode === 'CATEGORY' && (
                  <div className="grid gap-4 border-t pt-4 lg:grid-cols-[minmax(16rem,1.4fr)_minmax(12rem,1fr)_minmax(16rem,1.2fr)] lg:items-stretch">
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
                        <label className="flex h-10 cursor-pointer items-center gap-3 self-start rounded-sm border bg-background px-3 py-2 lg:mt-5.5">
                          <Checkbox
                            className="shrink-0"
                            checked={field.value}
                            onCheckedChange={(value) => field.onChange(Boolean(value))}
                          />
                          <span className="min-w-0 text-sm font-normal leading-5">
                            Include subcategories
                          </span>
                        </label>
                      )}
                    />
                  </div>
                )}
              </div>
            }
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
    </fieldset>
  );
}
