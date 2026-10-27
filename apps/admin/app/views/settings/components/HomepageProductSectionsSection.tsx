'use client';

import { type StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import { ProductMultiSelect } from '@/app/features/products/components/ProductMultiSelect';
import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Checkbox } from '@repo/ui/checkbox';
import { Input } from '@repo/ui/input';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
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
              </fieldset>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
