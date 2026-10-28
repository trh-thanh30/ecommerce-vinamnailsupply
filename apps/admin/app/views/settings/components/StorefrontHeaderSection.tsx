'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import { useCategoryTree } from '@/app/features/categories/hooks/use-categories';
import { type StorefrontGeneralSettingFormValues } from '@/app/schema/settings.schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { type UseFormReturn } from 'react-hook-form';
import { HeaderNavbarPreview } from './HeaderNavbarPreview';
import { Field } from './StorefrontFormField';
import { fieldError } from './storefront-setting-form.utils';

interface StorefrontHeaderSectionProps {
  form: UseFormReturn<StorefrontGeneralSettingFormValues>;
  disabled: boolean;
}

export function StorefrontHeaderSection({ form, disabled }: StorefrontHeaderSectionProps) {
  const { data: categoryTree = [], isLoading: isCategoryTreeLoading } = useCategoryTree();
  const values = form.watch();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-2xl font-medium">Header</CardTitle>
        <CardDescription>
          Choose which product categories appear in the storefront navigation.
        </CardDescription>
      </CardHeader>
      <CardContent
        className={`space-y-5 ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        aria-disabled={disabled}
      >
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
