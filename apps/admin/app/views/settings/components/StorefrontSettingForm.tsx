'use client';

import { CategoryMultiSelect } from '@/app/features/categories/components/CategoryMultiSelect';
import {
  storefrontSettingSchema,
  type StorefrontSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontSetting,
  type StorefrontSocialLink,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Save, Settings2, Trash2 } from 'lucide-react';
import type React from 'react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';

interface StorefrontSettingFormProps {
  setting?: StorefrontSetting;
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (data: StorefrontSettingFormValues) => void;
}

const SOCIAL_PLATFORMS: StorefrontSocialLink['platform'][] = [
  'instagram',
  'facebook',
  'twitter',
  'youtube',
];

export function StorefrontSettingForm({
  setting,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontSettingFormProps) {
  const form = useForm<StorefrontSettingFormValues>({
    resolver: zodResolver(storefrontSettingSchema),
    defaultValues: getDefaultValues(setting),
  });
  const values = form.watch();
  const disabled = isLoading || isPending;

  useEffect(() => {
    form.reset(getDefaultValues(setting));
  }, [form, setting]);

  const addExploreLink = () => {
    form.setValue(
      'footer_config.explore_links',
      [...values.footer_config.explore_links, { label: '', href: '' }],
      { shouldDirty: true },
    );
  };

  const removeExploreLink = (index: number) => {
    form.setValue(
      'footer_config.explore_links',
      values.footer_config.explore_links.filter((_, itemIndex) => itemIndex !== index),
      { shouldDirty: true },
    );
  };

  const addBusinessHour = () => {
    form.setValue('footer_config.business_hours', [...values.footer_config.business_hours, ''], {
      shouldDirty: true,
    });
  };

  const removeBusinessHour = (index: number) => {
    form.setValue(
      'footer_config.business_hours',
      values.footer_config.business_hours.filter((_, itemIndex) => itemIndex !== index),
      { shouldDirty: true },
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Homepage & Header
          </CardTitle>
          <CardDescription>
            Control product counts on homepage and choose which categories appear in the header.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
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
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Footer</CardTitle>
          <CardDescription>
            Customize public footer content, links, contact, and social URLs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Field
            label="Brand description"
            error={fieldError(form, 'footer_config.brand_description')}
          >
            <Textarea disabled={disabled} {...form.register('footer_config.brand_description')} />
          </Field>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Explore title" error={fieldError(form, 'footer_config.explore_title')}>
              <Input disabled={disabled} {...form.register('footer_config.explore_title')} />
            </Field>
            <Field
              label="Information title"
              error={fieldError(form, 'footer_config.information_title')}
            >
              <Input disabled={disabled} {...form.register('footer_config.information_title')} />
            </Field>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Label>Explore links</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addExploreLink}
                disabled={disabled}
              >
                Add link
              </Button>
            </div>
            <div className="space-y-3">
              {values.footer_config.explore_links.map((_, index) => (
                <div key={index} className="grid gap-2 md:grid-cols-[1fr_1.5fr_auto]">
                  <Input
                    placeholder="Label"
                    disabled={disabled}
                    {...form.register(`footer_config.explore_links.${index}.label`)}
                  />
                  <Input
                    placeholder="URL"
                    disabled={disabled}
                    {...form.register(`footer_config.explore_links.${index}.href`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled || values.footer_config.explore_links.length <= 1}
                    onClick={() => removeExploreLink(index)}
                    aria-label="Remove footer link"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Address" error={fieldError(form, 'footer_config.address')}>
              <Textarea disabled={disabled} {...form.register('footer_config.address')} />
            </Field>
            <div className="space-y-4">
              <Field label="Phone" error={fieldError(form, 'footer_config.phone')}>
                <Input disabled={disabled} {...form.register('footer_config.phone')} />
              </Field>
              <Field label="Email" error={fieldError(form, 'footer_config.email')}>
                <Input disabled={disabled} {...form.register('footer_config.email')} />
              </Field>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Label>Business hours</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addBusinessHour}
                disabled={disabled}
              >
                Add line
              </Button>
            </div>
            {values.footer_config.business_hours.map((_, index) => (
              <div key={index} className="grid gap-2 md:grid-cols-[1fr_auto]">
                <Input
                  disabled={disabled}
                  {...form.register(`footer_config.business_hours.${index}`)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled || values.footer_config.business_hours.length <= 1}
                  onClick={() => removeBusinessHour(index)}
                  aria-label="Remove business hour"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Newsletter title"
              error={fieldError(form, 'footer_config.newsletter_title')}
            >
              <Input disabled={disabled} {...form.register('footer_config.newsletter_title')} />
            </Field>
            <Field
              label="Newsletter description"
              error={fieldError(form, 'footer_config.newsletter_description')}
            >
              <Input
                disabled={disabled}
                {...form.register('footer_config.newsletter_description')}
              />
            </Field>
            <Field label="Copyright name" error={fieldError(form, 'footer_config.copyright_name')}>
              <Input disabled={disabled} {...form.register('footer_config.copyright_name')} />
            </Field>
            <Field label="Copyright note" error={fieldError(form, 'footer_config.copyright_note')}>
              <Input disabled={disabled} {...form.register('footer_config.copyright_note')} />
            </Field>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {SOCIAL_PLATFORMS.map((platform, index) => (
              <Field
                key={platform}
                label={`${platform.charAt(0).toUpperCase()}${platform.slice(1)} URL`}
              >
                <input
                  type="hidden"
                  {...form.register(`footer_config.social_links.${index}.platform`)}
                  value={platform}
                />
                <Input
                  disabled={disabled}
                  {...form.register(`footer_config.social_links.${index}.href`)}
                />
              </Field>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={disabled}>
          <Save className="mr-2 h-4 w-4" />
          {isPending ? 'Saving...' : 'Save Storefront Settings'}
        </Button>
      </div>
    </form>
  );
}

function getDefaultValues(setting?: StorefrontSetting): StorefrontSettingFormValues {
  const values = setting ?? DEFAULT_STOREFRONT_SETTING_VALUES;

  return {
    home_best_sellers_limit: values.home_best_sellers_limit,
    home_latest_products_limit: values.home_latest_products_limit,
    header_category_ids: values.header_category_ids,
    footer_config: {
      ...DEFAULT_STOREFRONT_SETTING_VALUES.footer_config,
      ...values.footer_config,
      explore_links: values.footer_config.explore_links.length
        ? values.footer_config.explore_links
        : DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.explore_links,
      business_hours: values.footer_config.business_hours.length
        ? values.footer_config.business_hours
        : DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.business_hours,
      social_links: SOCIAL_PLATFORMS.map((platform) => {
        return (
          values.footer_config.social_links.find((link) => link.platform === platform) ??
          DEFAULT_STOREFRONT_SETTING_VALUES.footer_config.social_links.find(
            (link) => link.platform === platform,
          )!
        );
      }),
    },
  };
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function fieldError(form: ReturnType<typeof useForm<StorefrontSettingFormValues>>, name: string) {
  const parts = name.split('.');
  let current: unknown = form.formState.errors;
  for (const part of parts) {
    current =
      current && typeof current === 'object'
        ? (current as Record<string, unknown>)[part]
        : undefined;
  }
  return current &&
    typeof current === 'object' &&
    'message' in current &&
    typeof current.message === 'string'
    ? current.message
    : undefined;
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}
