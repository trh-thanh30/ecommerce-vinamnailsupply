'use client';

import {
  storefrontGeneralSettingSchema,
  type StorefrontGeneralSettingFormValues,
} from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { type StorefrontSetting } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent } from '@repo/ui/card';
import { ArrowRight, PanelsTopLeft } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useUnsavedChangesWarning } from '@/app/hooks/use-unsaved-changes-warning';
import { SettingsSaveBar } from './SettingsSaveBar';
import { StorefrontFooterSection } from './StorefrontFooterSection';
import { StorefrontHeaderSection } from './StorefrontHeaderSection';
import { getStorefrontGeneralDefaultValues } from './storefront-setting-form.utils';

interface StorefrontSettingFormProps {
  setting?: StorefrontSetting;
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (data: StorefrontGeneralSettingFormValues) => void;
}

export function StorefrontSettingForm({
  setting,
  isLoading,
  isPending,
  onSubmit,
}: StorefrontSettingFormProps) {
  const form = useForm<StorefrontGeneralSettingFormValues>({
    resolver: zodResolver(storefrontGeneralSettingSchema),
    defaultValues: getStorefrontGeneralDefaultValues(setting),
  });
  const disabled = isLoading || isPending;
  const isDirty = form.formState.isDirty;

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    form.reset(getStorefrontGeneralDefaultValues(setting));
  }, [form, setting]);

  return (
    <form id="storefront-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <SettingsSaveBar
        formId="storefront-form"
        isDirty={isDirty}
        isPending={isPending}
        isLoading={isLoading}
        onDiscard={() => form.reset(getStorefrontGeneralDefaultValues(setting))}
        saveLabel="Save storefront"
      />

      <Card className="border-dashed">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-lg bg-foreground p-2 text-background">
              <PanelsTopLeft className="h-4 w-4" />
            </span>
            <div>
              <p className="font-medium">Homepage product sections</p>
              <p className="text-sm text-muted-foreground">
                Manage section order, product sources, manual picks, and live card previews.
              </p>
            </div>
          </div>
          <Button asChild type="button" variant="outline" className="shrink-0 gap-2">
            <Link href="/settings/storefront/homepage-sections">
              Manage sections
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      <StorefrontHeaderSection form={form} disabled={disabled} />
      <StorefrontFooterSection form={form} disabled={disabled} />
    </form>
  );
}
