'use client';

import { type StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import { ProductMultiSelect } from '@/app/features/products/components/ProductMultiSelect';
import { CategorySelect } from '@/app/features/categories/components/CategorySelect';
import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Database, Eye, EyeOff, FolderTree, LockKeyhole } from 'lucide-react';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { Field } from './StorefrontFormField';
import { fieldError } from './storefront-setting-form.utils';

interface HomepageProductSectionsSectionProps {
  form: UseFormReturn<StorefrontSettingFormValues>;
  disabled: boolean;
}

const ALGORITHM_LABELS = {
  LATEST_PRODUCTS: 'Newest products first',
  MOST_VIEWED: 'Highest view count first',
  BEST_SELLERS: 'Highest sold count first',
} as const;

export function HomepageProductSectionsSection({
  form,
  disabled,
}: HomepageProductSectionsSectionProps) {
  const sections = form.watch('homepage_product_sections');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-medium">Homepage Product Sections</CardTitle>
        <CardDescription>
          Rename, resize, or hide the three system sections. Their product algorithms remain
          protected.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sections.map((section, index) => {
            const titlePath = `homepage_product_sections.${index}.title` as const;
            const limitPath = `homepage_product_sections.${index}.product_limit` as const;
            const activePath = `homepage_product_sections.${index}.is_active` as const;
            const productIdsPath =
              `homepage_product_sections.${index}.selected_product_ids` as const;
            const modePath = `homepage_product_sections.${index}.selection_mode` as const;
            const categoryPath = `homepage_product_sections.${index}.category_id` as const;
            const categorySortPath = `homepage_product_sections.${index}.category_sort` as const;
            const descendantsPath =
              `homepage_product_sections.${index}.include_descendants` as const;

            return (
              <fieldset
                key={section.id}
                disabled={disabled}
                className="grid gap-5 rounded-xl border border-border bg-muted/20 p-4 disabled:opacity-60 lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.8fr)]"
              >
                <input type="hidden" {...form.register(`homepage_product_sections.${index}.id`)} />
                <input
                  type="hidden"
                  {...form.register(`homepage_product_sections.${index}.fallback_strategy`)}
                />

                <div>
                  <div className="mb-5 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <Badge variant="outline" className="gap-1.5 font-normal">
                        <LockKeyhole className="h-3 w-3" />
                        System section
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {ALGORITHM_LABELS[section.fallback_strategy]}
                      </p>
                    </div>
                    {section.is_active ? (
                      <Eye className="h-4 w-4 text-emerald-600" aria-label="Visible" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-muted-foreground" aria-label="Hidden" />
                    )}
                  </div>

                  <div className="space-y-4">
                    <Field label="Section name" error={fieldError(form, titlePath)}>
                      <Input maxLength={80} {...form.register(titlePath)} />
                    </Field>

                    <Field label="Products shown" error={fieldError(form, limitPath)}>
                      <Input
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
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="DEFAULT_ALGORITHM">Default algorithm</SelectItem>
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
                        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5 text-sm font-medium">
                          Show on homepage
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(value) => field.onChange(Boolean(value))}
                          />
                        </label>
                      )}
                    />
                  </div>
                </div>

                {section.selection_mode === 'MANUAL' ? (
                  <Controller
                    control={form.control}
                    name={productIdsPath}
                    render={({ field }) => (
                      <ProductMultiSelect
                        value={field.value}
                        onChange={field.onChange}
                        disabled={disabled}
                        maxSelections={60}
                        reorderable
                      />
                    )}
                  />
                ) : section.selection_mode === 'CATEGORY' ? (
                  <div className="space-y-4 rounded-xl border bg-background p-4">
                    <div className="flex items-start gap-3">
                      <span className="rounded-lg bg-primary/10 p-2 text-primary">
                        <FolderTree className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-medium">Automatic category products</p>
                        <p className="text-xs text-muted-foreground">
                          Products update automatically when the selected category changes.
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
                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3">
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={(value) => field.onChange(Boolean(value))}
                          />
                          <span>
                            <span className="block text-sm font-medium">Include subcategories</span>
                            <span className="block text-xs text-muted-foreground">
                              Include products assigned to all descendant categories.
                            </span>
                          </span>
                        </label>
                      )}
                    />
                  </div>
                ) : (
                  <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed bg-background p-6 text-center">
                    <div className="max-w-sm space-y-2">
                      <Database className="mx-auto h-6 w-6 text-muted-foreground" />
                      <p className="text-sm font-medium">Default algorithm active</p>
                      <p className="text-xs text-muted-foreground">
                        {ALGORITHM_LABELS[section.fallback_strategy]}. Change the source to override
                        it.
                      </p>
                    </div>
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
