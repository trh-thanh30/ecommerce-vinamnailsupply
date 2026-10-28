'use client';

import { type StorefrontGeneralSettingFormValues } from '@/app/schema/settings.schema';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Trash2 } from 'lucide-react';
import { type UseFormReturn } from 'react-hook-form';
import { Field, Textarea } from './StorefrontFormField';
import { SOCIAL_PLATFORMS, fieldError } from './storefront-setting-form.utils';

interface StorefrontFooterSectionProps {
  form: UseFormReturn<StorefrontGeneralSettingFormValues>;
  disabled: boolean;
}

export function StorefrontFooterSection({ form, disabled }: StorefrontFooterSectionProps) {
  const values = form.watch();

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
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl font-medium">Footer</CardTitle>
        <CardDescription>
          Customize public footer content, links, contact, and social URLs used across footer,
          product details, and wholesale contact actions.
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
          <Label>Explore links</Label>
          <div className="space-y-3">
            {values.footer_config.explore_links.map((_, index) => (
              <div key={index} className="grid gap-2 md:grid-cols-[1fr_1.5fr_auto]">
                <Input
                  placeholder="Label"
                  disabled={disabled}
                  {...form.register(`footer_config.explore_links.${index}.label`)}
                />
                <div className="flex items-center gap-2 md:contents">
                  <Input
                    placeholder="URL"
                    disabled={disabled}
                    className="flex-1"
                    {...form.register(`footer_config.explore_links.${index}.href`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    disabled={disabled || values.footer_config.explore_links.length <= 1}
                    onClick={() => removeExploreLink(index)}
                    aria-label="Remove footer link"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={addExploreLink}
              disabled={disabled}
            >
              Add link
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Address" error={fieldError(form, 'footer_config.address')}>
            <Textarea
              placeholder="EWM House, Regent Street, Liverpool, England. L3 7BN"
              disabled={disabled}
              {...form.register('footer_config.address')}
            />
          </Field>
          <div className="space-y-4">
            <Field label="Phone" error={fieldError(form, 'footer_config.phone')}>
              <Input
                placeholder="+44 73 8370 8370"
                disabled={disabled}
                {...form.register('footer_config.phone')}
              />
            </Field>
            <Field label="Email" error={fieldError(form, 'footer_config.email')}>
              <Input
                placeholder="admin@vinamnailsupply.co.uk"
                disabled={disabled}
                {...form.register('footer_config.email')}
              />
            </Field>
          </div>
        </div>

        <div className="space-y-3">
          <Label>Business hours</Label>
          <div className="space-y-3">
            {values.footer_config.business_hours.map((_, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  className="flex-1"
                  disabled={disabled}
                  {...form.register(`footer_config.business_hours.${index}`)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  disabled={disabled || values.footer_config.business_hours.length <= 1}
                  onClick={() => removeBusinessHour(index)}
                  aria-label="Remove business hour"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={addBusinessHour}
              disabled={disabled}
            >
              Add line
            </Button>
          </div>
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
            <Input disabled={disabled} {...form.register('footer_config.newsletter_description')} />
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
                placeholder={`https://${platform}.com/your-store`}
                disabled={disabled}
                {...form.register(`footer_config.social_links.${index}.href`)}
              />
            </Field>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
