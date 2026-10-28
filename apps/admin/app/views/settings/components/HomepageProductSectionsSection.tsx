'use client';

import { type HomepageSectionsSettingFormValues } from '@/app/schema/settings.schema';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@repo/ui/tooltip';
import { Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, type UseFormReturn } from 'react-hook-form';
import { HomepageProductSectionEditor } from './HomepageProductSectionEditor';

interface HomepageProductSectionsSectionProps {
  form: UseFormReturn<HomepageSectionsSettingFormValues>;
  persistedSections: HomepageSectionsSettingFormValues['homepage_product_sections'];
  disabled: boolean;
}

const SOURCE_LABELS = {
  DEFAULT_ALGORITHM: 'Algorithm',
  MANUAL: 'Manual products',
  CATEGORY: 'Category + manual',
} as const;

export function HomepageProductSectionsSection({
  form,
  persistedSections,
  disabled,
}: HomepageProductSectionsSectionProps) {
  const sections = form.watch('homepage_product_sections');
  const [selectedSectionId, setSelectedSectionId] = useState<string>();
  const { append, move, remove } = useFieldArray({
    control: form.control,
    name: 'homepage_product_sections',
  });

  const selectedIndex = sections.findIndex((section) => section.id === selectedSectionId);
  const activeIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const activeSection = sections[activeIndex];

  useEffect(() => {
    if (sections.length > 0 && !sections.some((section) => section.id === selectedSectionId)) {
      setSelectedSectionId(sections[0]?.id);
    }
  }, [sections, selectedSectionId]);

  const addSection = () => {
    const id = crypto.randomUUID();
    append({
      id,
      title: 'NEW PRODUCT SECTION',
      fallback_strategy: 'NONE',
      selection_mode: 'MANUAL',
      category_id: null,
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 20,
      is_active: true,
      pinned_product_ids: [],
      excluded_product_ids: [],
    });
    setSelectedSectionId(id);
  };

  const removeSection = (index: number) => {
    const nextSection = sections[index + 1] ?? sections[index - 1];
    remove(index);
    setSelectedSectionId(nextSection?.id);
  };

  return (
    <Card className="overflow-visible">
      <CardHeader className="gap-4 border-b sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="text-2xl font-medium">Homepage product sections</CardTitle>
          <CardDescription>
            Select a section from the rail, then configure and preview it in the workspace.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          className="shrink-0 gap-2"
          disabled={disabled || sections.length >= 12}
          onClick={addSection}
        >
          <Plus className="h-4 w-4" />
          Add section
        </Button>
      </CardHeader>

      <CardContent className="p-0">
        <div className="min-h-144">
          <div className="border-b bg-muted/10 p-3">
            <div className="mb-2 flex items-center justify-between px-0.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Section order
              </p>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Badge variant="secondary" className="tabular-nums">
                        {sections.length} of 12 sections
                      </Badge>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Maximum 12 homepage sections, including system sections.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div
              role="tablist"
              aria-label="Homepage product sections"
              className="flex snap-x gap-2 overflow-x-auto pb-0.5"
            >
              {sections.map((section, index) => {
                const selected = index === activeIndex;

                return (
                  <button
                    key={section.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="homepage-section-editor"
                    onClick={() => setSelectedSectionId(section.id)}
                    className={[
                      'w-56 shrink-0 snap-start rounded-md border p-3 text-left transition-colors sm:w-64',
                      selected
                        ? 'border-foreground/50 bg-muted/50 text-foreground'
                        : 'border-border bg-background hover:border-foreground/50 hover:bg-muted/50',
                    ].join(' ')}
                  >
                    <span className="flex items-center justify-between gap-1.5">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="truncate text-sm font-medium">
                          {section.title || 'Untitled section'}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        title={section.is_active ? 'Visible on homepage' : 'Hidden from homepage'}
                        className={`h-2 w-2 shrink-0 rounded-full ${section.is_active ? 'bg-emerald-500' : 'bg-muted-foreground'}`}
                      />
                      <span className="sr-only">
                        {section.is_active ? 'Visible on homepage' : 'Hidden from homepage'}
                      </span>
                    </span>
                    <span className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{SOURCE_LABELS[section.selection_mode]}</span>
                      <span className="tabular-nums">{section.product_limit} products</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div id="homepage-section-editor" role="tabpanel" className="min-w-0 p-4 lg:p-6">
            {activeSection ? (
              <HomepageProductSectionEditor
                key={activeSection.id}
                form={form}
                section={activeSection}
                persistedSection={persistedSections.find(
                  (section) => section.id === activeSection.id,
                )}
                index={activeIndex}
                sectionCount={sections.length}
                disabled={disabled}
                onMove={move}
                onRemove={removeSection}
              />
            ) : (
              <div className="flex min-h-[28rem] items-center justify-center text-sm text-muted-foreground">
                Add a section to begin configuring the homepage.
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
