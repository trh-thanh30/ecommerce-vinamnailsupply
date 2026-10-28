'use client';

import {
  useSaveStorefrontHomepage,
  useStorefrontSetting,
} from '@/app/features/settings/hooks/use-settings';
import { type HomepageSectionsSettingFormValues } from '@/app/schema/settings.schema';
import { type SaveStorefrontHomepagePayload, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { HomepageSectionsSettingForm } from './components/HomepageSectionsSettingForm';
import { SettingsPageHeader } from './components/SettingsPageHeader';

export function HomepageSectionsSettingsView() {
  const { data: storefrontSetting, isLoading } = useStorefrontSetting();
  const saveStorefrontHomepage = useSaveStorefrontHomepage();
  const toast = useToast();

  const handleSubmit = async (data: HomepageSectionsSettingFormValues) => {
    try {
      await saveStorefrontHomepage.mutateAsync({
        homepage_product_sections: data.homepage_product_sections,
      } satisfies SaveStorefrontHomepagePayload);
      toast.success('Homepage sections updated successfully');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update homepage sections';
      toast.error(message);
    }
  };

  return (
    <div className="mx-auto max-w-8xl space-y-6">
      <SettingsPageHeader
        title="Homepage Sections"
        description="Curate, order, and preview the product rails shown on the storefront homepage."
        guide="storefront"
      >
        <Button asChild variant="outline" className="gap-2">
          <Link href="/settings/storefront">
            <ArrowLeft className="h-4 w-4" />
            Storefront settings
          </Link>
        </Button>
      </SettingsPageHeader>

      <HomepageSectionsSettingForm
        setting={storefrontSetting}
        isLoading={isLoading}
        isPending={saveStorefrontHomepage.isPending}
        savedAt={saveStorefrontHomepage.isSuccess ? saveStorefrontHomepage.submittedAt : 0}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
