'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { type StorefrontSettingFormValues } from '@/app/schema/settings.schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { type UseFormReturn } from 'react-hook-form';
import { HeaderNavbarPreview } from './HeaderNavbarPreview';
import { Field } from './StorefrontFormField';
import { fieldError } from './storefront-setting-form.utils';

interface StorefrontHeaderSectionProps {
  form: UseFormReturn<StorefrontSettingFormValues>;
  disabled: boolean;
}

export function StorefrontHeaderSection({ form, disabled }: StorefrontHeaderSectionProps) {
  const { data: categoryTree = [], isLoading: isCategoryTreeLoading } = useCategoryTree();
  const values = form.watch();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl font-medium">
          Homepage & Header
        </CardTitle>
        <CardDescription>
          Control product counts on homepage and choose which categories appear in the header.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-3">
          <Field
            label="Best sellers product count"
            error={fieldError(form, 'home_best_sellers_limit')}
          >
            <Input
              type="number"
              min={1}
              max={60}
              disabled={disabled}
              {...form.register('home_best_sellers_limit', { valueAsNumber: true })}
            />
          </Field>
          <Field
            label="Latest products count"
            error={fieldError(form, 'home_latest_products_limit')}
          >
            <Input
              type="number"
              min={1}
              max={60}
              disabled={disabled}
              {...form.register('home_latest_products_limit', { valueAsNumber: true })}
            />
          </Field>
          <Field
            label="Most viewed products count"
            error={fieldError(form, 'home_most_viewed_limit')}
          >
            <Input
              type="number"
              min={1}
              max={60}
              disabled={disabled}
              {...form.register('home_most_viewed_limit', { valueAsNumber: true })}
            />
          </Field>
        </div>

        <Field label="Header navbar categories" error={fieldError(form, 'header_category_ids')}>
          <CategoryMultiSelect
            value={values.header_category_ids}
            onChange={(categoryIds) =>
              form.setValue('header_category_ids', categoryIds, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            placeholder="Search categories to show in navbar..."
          />
          <p className="text-xs text-muted-foreground">
            Leave empty to keep the current default category order.
          </p>
          <HeaderNavbarPreview
            categories={categoryTree}
            selectedCategoryIds={values.header_category_ids}
            isLoading={isCategoryTreeLoading}
          />
        </Field>
      </CardContent>
    </Card>
  );
}
