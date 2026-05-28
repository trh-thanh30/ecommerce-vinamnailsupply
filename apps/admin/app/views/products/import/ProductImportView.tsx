'use client';

import { UploadPanel } from '@/app/components/ui/upload-input';
import type {
  ProductImportColumnMapping,
  ProductImportDraftItem,
} from '@/app/features/product-import/api/product-import.api';
import {
  useCommitProductImport,
  useCreateProductImportSession,
  useProductImportSession,
  useUpdateProductImportItem,
  useUpdateProductImportMapping,
  useUpdateProductImportSelection,
} from '@/app/features/product-import/hooks/use-product-import';
import { useTaxCategories } from '@/app/features/tax-categories/hooks/use-tax-categories';
import { useOffsetScrollY } from '@/app/hooks/use-offset-scroll-y';
import { CommitOptionsPanel } from '@/app/views/products/components/CommitOptionsPanel';
import { ProductImportItemDialog } from '@/app/views/products/components/ProductImportItemDialog';
import { SummaryPanel } from '@/app/views/products/components/StatsImport';
import { PreviewTable } from '@/app/views/products/components/TablePreviewImport';
import { getErrorMessage } from '@/app/views/products/utils';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { ArrowLeft, DatabaseZap, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

export function ProductImportView() {
  const toast = useToast();
  const processingToastIdRef = useRef<string | number | undefined>(undefined);
  const completedToastSessionIdRef = useRef<string | undefined>(undefined);
  const committedToastSessionIdRef = useRef<string | undefined>(undefined);
  const failedToastSessionIdRef = useRef<string | undefined>(undefined);
  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const scrollToOffsetY = useOffsetScrollY(88);
  const [sessionId, setSessionId] = useState<string>();
  const [mappingDraft, setMappingDraft] = useState<ProductImportColumnMapping>({});
  const [commitMode, setCommitMode] = useState<'create_only' | 'upsert' | 'skip_existing'>(
    'create_only',
  );
  const [createMissingBrand, setCreateMissingBrand] = useState(true);
  const [createMissingCategory, setCreateMissingCategory] = useState(true);
  const [defaultTaxCategoryId, setDefaultTaxCategoryId] = useState<string>('');
  const [editingItem, setEditingItem] = useState<ProductImportDraftItem | null>(null);
  const [displayedProgress, setDisplayedProgress] = useState(0);

  const createSession = useCreateProductImportSession();
  const { data: session } = useProductImportSession(sessionId);
  const updateMapping = useUpdateProductImportMapping(sessionId ?? '');
  const updateItem = useUpdateProductImportItem(sessionId ?? '');
  const updateSelection = useUpdateProductImportSelection(sessionId ?? '');
  const commitImport = useCommitProductImport(sessionId ?? '');
  const { data: taxCategories = [] } = useTaxCategories();
  const isSessionProcessing = session?.status === 'queued' || session?.status === 'processing';
  const isSessionCommitting = session?.status === 'committing';
  const isSessionWorking = isSessionProcessing || isSessionCommitting;
  const isSessionComplete = session?.status === 'ready' || session?.status === 'committed';
  const sessionProgress = Math.max(0, Math.min(100, Math.round(session?.progress ?? 0)));
  const visibleProgress =
    isSessionWorking || isSessionComplete ? displayedProgress : sessionProgress;
  const commitActionLabel =
    commitMode === 'upsert'
      ? 'Create/update products'
      : commitMode === 'skip_existing'
        ? 'Create new products'
        : 'Create products';

  const selectedKeys = useMemo(
    () =>
      session?.items
        .filter((item) => item.selected && item.status !== 'error')
        .map((item) => item.key) ?? [],
    [session?.items],
  );

  const defaultTax = useMemo(
    () => taxCategories.find((category) => category.is_default) ?? taxCategories[0],
    [taxCategories],
  );

  useEffect(() => {
    if (!session) return;

    if (
      session.status === 'queued' ||
      session.status === 'processing' ||
      session.status === 'committing'
    ) {
      const label =
        session.status === 'committing'
          ? 'Importing selected products'
          : session.status === 'queued'
            ? 'Queued import file'
            : 'Processing import file';
      processingToastIdRef.current = toast.loading(`${label}... ${visibleProgress}%`, {
        id: processingToastIdRef.current,
        duration: Infinity,
      });
      return;
    }

    if (
      (session.status === 'ready' || session.status === 'committed') &&
      processingToastIdRef.current &&
      visibleProgress < 100
    ) {
      processingToastIdRef.current = toast.loading(`Finishing... ${visibleProgress}%`, {
        id: processingToastIdRef.current,
        duration: Infinity,
      });
      return;
    }

    if (processingToastIdRef.current) {
      toast.dismiss(processingToastIdRef.current);
      processingToastIdRef.current = undefined;
    }

    if (session.status === 'ready' && completedToastSessionIdRef.current !== session.id) {
      completedToastSessionIdRef.current = session.id;
      toast.success('File processed. Review products before importing.');
      const scrollToPreview = () => {
        window.requestAnimationFrame(() => {
          scrollToOffsetY(previewSectionRef.current);
        });
      };

      window.setTimeout(scrollToPreview, 300);
      window.setTimeout(scrollToPreview, 700);
    }

    if (session.status === 'committed' && committedToastSessionIdRef.current !== session.id) {
      committedToastSessionIdRef.current = session.id;
      const result = session.commit_result;
      toast.success(
        result
          ? `Import complete: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped, ${result.failed} failed`
          : 'Import complete',
      );
    }

    if (session.status === 'failed' && failedToastSessionIdRef.current !== session.id) {
      failedToastSessionIdRef.current = session.id;
      toast.error(session.error || 'Import processing failed');
    }
  }, [scrollToOffsetY, session, toast, visibleProgress]);

  useEffect(() => {
    if (!session) {
      setDisplayedProgress(0);
      return;
    }

    if (isSessionWorking) {
      const interval = window.setInterval(() => {
        setDisplayedProgress((current) => {
          if (current > 95) return 95;
          const backendFloor = Math.max(sessionProgress, 8);
          const nextBase = Math.max(current, backendFloor);
          const step = nextBase < 55 ? 3 : nextBase < 85 ? 2 : 1;
          return Math.min(95, nextBase + step);
        });
      }, 160);

      return () => window.clearInterval(interval);
    }

    if (isSessionComplete) {
      const interval = window.setInterval(() => {
        setDisplayedProgress((current) => {
          if (current >= 100) return 100;
          return Math.min(100, Math.max(current, 95) + 2);
        });
      }, 80);

      return () => window.clearInterval(interval);
    }

    if (session.status === 'failed') {
      setDisplayedProgress(100);
      return;
    }

    setDisplayedProgress(0);
  }, [isSessionComplete, isSessionWorking, session, sessionProgress]);

  async function handleFile(file?: File) {
    if (!file) return;
    try {
      setDisplayedProgress(0);
      const nextSession = await createSession.mutateAsync(file);
      setDisplayedProgress(Math.max(8, nextSession.progress));
      setSessionId(nextSession.id);
      setMappingDraft(nextSession.mapping);
      setDefaultTaxCategoryId(defaultTax?.id ?? '');
    } catch (error) {
      if (processingToastIdRef.current) {
        toast.dismiss(processingToastIdRef.current);
        processingToastIdRef.current = undefined;
      }
      toast.error(getErrorMessage(error, 'Could not parse import file'));
    }
  }

  async function applyMapping() {
    if (!sessionId) return;
    try {
      const nextSession = await updateMapping.mutateAsync(mappingDraft);
      setMappingDraft(nextSession.mapping);
      toast.success('Mapping applied');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not apply mapping'));
    }
  }

  async function commitSelected() {
    if (!sessionId || !selectedKeys.length) return;
    try {
      setDisplayedProgress(0);
      await commitImport.mutateAsync({
        selected_item_keys: selectedKeys,
        mode: commitMode,
        create_missing_brand: createMissingBrand,
        create_missing_category: createMissingCategory,
        default_tax_category_id: defaultTaxCategoryId || defaultTax?.id,
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Import failed'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="h-8 px-2">
              <Link href="/products">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Products
              </Link>
            </Button>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Import products</h1>
          <p className="text-sm text-muted-foreground">
            Upload Excel, review mapped products, then commit only selected valid rows.
          </p>
        </div>

        <Button
          onClick={commitSelected}
          size="lg"
          className="min-w-45 justify-center"
          disabled={
            !selectedKeys.length ||
            commitImport.isPending ||
            isSessionProcessing ||
            isSessionCommitting
          }
        >
          {commitImport.isPending || isSessionCommitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <DatabaseZap className="mr-2 h-4 w-4" />
          )}
          {isSessionCommitting ? `Saving... ${visibleProgress}%` : commitActionLabel}
        </Button>
      </div>

      <UploadPanel
        isPending={createSession.isPending || isSessionProcessing}
        isProcessing={isSessionProcessing}
        progress={visibleProgress}
        onFile={handleFile}
      />

      {session && (
        <>
          <SummaryPanel session={session} />
          {session.status === 'ready' || session.status === 'committed' ? (
            <>
              <CommitOptionsPanel
                mode={commitMode}
                createMissingBrand={createMissingBrand}
                createMissingCategory={createMissingCategory}
                defaultTaxCategoryId={defaultTaxCategoryId || defaultTax?.id || ''}
                taxCategories={taxCategories || []}
                onModeChange={setCommitMode}
                onCreateMissingBrandChange={setCreateMissingBrand}
                onCreateMissingCategoryChange={setCreateMissingCategory}
                onDefaultTaxCategoryChange={setDefaultTaxCategoryId}
              />
              <div ref={previewSectionRef}>
                <PreviewTable
                  session={session}
                  isUpdating={updateItem.isPending}
                  isUpdatingSelection={updateSelection.isPending}
                  onEdit={setEditingItem}
                  mappingDraft={mappingDraft}
                  updateMapping={updateMapping}
                  applyMapping={applyMapping}
                  setMappingDraft={setMappingDraft}
                  onSelect={(itemKey, selected) => {
                    if (!sessionId) return;
                    updateItem.mutate({ itemKey, selected });
                  }}
                  onBulkSelect={(itemKeys, selected, affectedCount) => {
                    if (!sessionId) return;
                    updateSelection.mutate(
                      { item_keys: itemKeys, selected },
                      {
                        onSuccess: () => {
                          toast.success(
                            selected
                              ? `Selected ${affectedCount} products`
                              : `Unselected ${affectedCount} products`,
                          );
                        },
                        onError: (error) => {
                          toast.error(getErrorMessage(error, 'Could not update product selection'));
                        },
                      },
                    );
                  }}
                />
              </div>
              <ProductImportItemDialog
                item={editingItem}
                isOpen={Boolean(editingItem)}
                isSaving={updateItem.isPending}
                onOpenChange={(open) => {
                  if (!open) setEditingItem(null);
                }}
                onSave={(itemKey, product, variants) => {
                  if (!sessionId) return;
                  updateItem.mutate(
                    { itemKey, product, variants },
                    {
                      onSuccess: () => {
                        toast.success('Import draft updated');
                        setEditingItem(null);
                      },
                      onError: (error) => {
                        toast.error(getErrorMessage(error, 'Could not update import draft'));
                      },
                    },
                  );
                }}
              />
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
