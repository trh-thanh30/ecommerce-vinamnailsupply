'use client';

import { UploadPanel } from '@/app/components/ui/upload-input';
import type {
  ProductImportColumnMapping,
  ProductImportDraftItem,
  ProductImportSession,
} from '@/app/features/product-import/api/product-import.api';
import {
  useCancelProductImport,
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
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { ArrowLeft, DatabaseZap, Loader2, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

const ACTIVE_PRODUCT_IMPORT_SESSION_KEY = 'product-import.activeSessionId';

function getStoredActiveSessionId() {
  if (typeof window === 'undefined') return undefined;
  return window.sessionStorage.getItem(ACTIVE_PRODUCT_IMPORT_SESSION_KEY) ?? undefined;
}

export function ProductImportView() {
  const toast = useToast();
  const router = useRouter();
  const processingToastIdRef = useRef<string | number | undefined>(undefined);
  const completedToastSessionIdRef = useRef<string | undefined>(undefined);
  const committedToastSessionIdRef = useRef<string | undefined>(undefined);
  const failedToastSessionIdRef = useRef<string | undefined>(undefined);
  const cancelledToastSessionIdRef = useRef<string | undefined>(undefined);
  const latestSessionRef = useRef<ProductImportSession | undefined>(undefined);
  const progressPhaseRef = useRef<string | undefined>(undefined);
  const initialMappingRef = useRef<{
    sessionId: string;
    mapping: ProductImportColumnMapping;
  }>(undefined);
  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const scrollToOffsetY = useOffsetScrollY(88);
  const [sessionId, setSessionId] = useState<string | undefined>(() => getStoredActiveSessionId());
  const [mappingDraft, setMappingDraft] = useState<ProductImportColumnMapping>({});
  const [commitMode, setCommitMode] = useState<'create_only' | 'upsert' | 'skip_existing'>(
    'upsert',
  );
  const [createMissingBrand, setCreateMissingBrand] = useState(true);
  const [createMissingCategory, setCreateMissingCategory] = useState(true);
  const [defaultTaxCategoryId, setDefaultTaxCategoryId] = useState<string>('');
  const [editingItem, setEditingItem] = useState<ProductImportDraftItem | null>(null);
  const [displayedProgress, setDisplayedProgress] = useState(0);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isCommitDialogOpen, setIsCommitDialogOpen] = useState(false);
  const [catalogImportMode, setCatalogImportMode] = useState<'keep' | 'replace'>('keep');
  const [uploadPanelKey, setUploadPanelKey] = useState(0);

  const createSession = useCreateProductImportSession();
  const { data: session, refetch: refetchSession } = useProductImportSession(sessionId);
  const updateMapping = useUpdateProductImportMapping(sessionId ?? '');
  const updateItem = useUpdateProductImportItem(sessionId ?? '');
  const updateSelection = useUpdateProductImportSelection(sessionId ?? '');
  const commitImport = useCommitProductImport(sessionId ?? '');
  const cancelImport = useCancelProductImport(sessionId ?? '');
  const { data: taxCategories = [] } = useTaxCategories();
  const isSessionProcessing = session?.status === 'queued' || session?.status === 'processing';
  const isSessionCommitting = session?.status === 'committing';
  const isSessionWorking = isSessionProcessing || isSessionCommitting;
  const isSavingSelection = updateItem.isPending || updateSelection.isPending;
  const isSessionComplete = session?.status === 'ready' || session?.status === 'committed';
  const canReviewImport = session?.status === 'ready' || session?.status === 'committed';
  const canShowPreview =
    canReviewImport ||
    ((session?.status === 'processing' || session?.status === 'committing') &&
      (session.items?.length ?? 0) > 0);
  const sessionProgress = Math.max(0, Math.min(100, Math.round(session?.progress ?? 0)));
  const visibleProgress =
    isSessionWorking || isSessionComplete ? displayedProgress : sessionProgress;
  const commitEtaLabel = useMemo(
    () => getCommitEtaLabel(session, visibleProgress),
    [session, visibleProgress],
  );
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
    latestSessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (!session || session.status !== 'ready') return;
    if (initialMappingRef.current?.sessionId === session.id) return;

    initialMappingRef.current = {
      sessionId: session.id,
      mapping: { ...session.mapping },
    };
    setMappingDraft(session.mapping);
  }, [session]);

  useEffect(() => {
    if (sessionId) {
      window.sessionStorage.setItem(ACTIVE_PRODUCT_IMPORT_SESSION_KEY, sessionId);
      return;
    }

    window.sessionStorage.removeItem(ACTIVE_PRODUCT_IMPORT_SESSION_KEY);
  }, [sessionId]);

  useEffect(() => {
    return () => {
      if (processingToastIdRef.current) {
        toast.dismiss(processingToastIdRef.current);
      }

      const latestSession = latestSessionRef.current;
      if (latestSession?.status === 'committing') {
        toast.info(
          'Product import is still running in the background. You can return to this page to check progress.',
          {
            duration: 8000,
          },
        );
      }
    };
  }, [toast]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (session && ['processing', 'committing', 'ready', 'queued'].includes(session.status)) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [session]);

  useEffect(() => {
    if (!session) {
      if (processingToastIdRef.current) {
        toast.dismiss(processingToastIdRef.current);
        processingToastIdRef.current = undefined;
      }
      return;
    }

    if (
      session.status === 'queued' ||
      session.status === 'processing' ||
      session.status === 'committing'
    ) {
      const label =
        session.status === 'committing'
          ? 'Importing selected products in background'
          : session.status === 'queued'
            ? 'Queued import file'
            : 'Processing import file';
      const etaText =
        session.status === 'committing' ? ` · ${commitEtaLabel ?? 'estimating time left'}` : '';
      processingToastIdRef.current = toast.loading(`${label}... ${visibleProgress}%${etaText}`, {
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
      window.sessionStorage.removeItem(ACTIVE_PRODUCT_IMPORT_SESSION_KEY);
      const result = session.commit_result;
      toast.success(
        result
          ? `Import complete: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped, ${result.archived ?? 0} archived, ${result.failed} failed`
          : 'Import complete',
      );
      router.push('/products');
    }

    if (session.status === 'failed' && failedToastSessionIdRef.current !== session.id) {
      failedToastSessionIdRef.current = session.id;
      toast.error(session.error || 'Import processing failed');
    }

    if (
      session.status === 'cancelled' &&
      sessionId &&
      cancelledToastSessionIdRef.current !== session.id
    ) {
      cancelledToastSessionIdRef.current = session.id;
      window.sessionStorage.removeItem(ACTIVE_PRODUCT_IMPORT_SESSION_KEY);
      toast.success('Import cancelled');
    }
  }, [commitEtaLabel, router, scrollToOffsetY, session, sessionId, toast, visibleProgress]);

  useEffect(() => {
    if (!session) {
      progressPhaseRef.current = undefined;
      setDisplayedProgress(0);
      return;
    }

    const progressPhase = `${session.id}:${session.status}`;
    if (progressPhaseRef.current !== progressPhase) {
      progressPhaseRef.current = progressPhase;

      setDisplayedProgress(getInitialDisplayedProgress(session, sessionProgress));
      return;
    }

    if (isSessionProcessing) {
      const interval = window.setInterval(() => {
        setDisplayedProgress((current) => {
          const backendFloor = Math.max(sessionProgress, session.status === 'queued' ? 3 : 8);
          const optimisticCeiling = Math.min(
            98,
            backendFloor + (backendFloor < 35 ? 4 : backendFloor < 80 ? 6 : 3),
          );
          const nextBase = Math.max(current, backendFloor);

          if (nextBase >= optimisticCeiling) return nextBase;

          const step = 1;
          return Math.min(optimisticCeiling, nextBase + step);
        });
      }, 300);

      return () => window.clearInterval(interval);
    }

    if (isSessionCommitting) {
      const interval = window.setInterval(() => {
        setDisplayedProgress((current) => {
          const backendFloor = Math.max(0, sessionProgress);
          const optimisticCeiling = Math.min(
            95,
            backendFloor + (backendFloor < 30 ? 3 : backendFloor < 80 ? 5 : 2),
          );
          const nextBase = Math.max(current, backendFloor);

          if (nextBase >= optimisticCeiling) return nextBase;

          return Math.min(optimisticCeiling, nextBase + 1);
        });
      }, 500);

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
  }, [isSessionComplete, isSessionCommitting, isSessionProcessing, session, sessionProgress]);

  async function handleFile(file?: File) {
    if (!file) return;
    if (isSessionWorking) {
      toast.error(
        'Please wait for the current product import to finish before uploading another file.',
      );
      return;
    }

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
      throw error;
    }
  }

  function restoreDefaultMapping() {
    if (initialMappingRef.current?.sessionId !== sessionId) return;
    setMappingDraft({ ...initialMappingRef?.current?.mapping });
  }

  async function commitSelected() {
    if (!sessionId || !selectedKeys.length) return;
    if (isSavingSelection) {
      toast.error('Please wait for product selection to finish saving');
      return;
    }

    setCatalogImportMode('keep');
    setIsCommitDialogOpen(true);
  }

  async function commitSelectedWithCatalogMode(replaceCatalog: boolean) {
    if (!sessionId || !selectedKeys.length) return;
    if (isSavingSelection) {
      toast.error('Please wait for product selection to finish saving');
      return;
    }

    try {
      const latestSession = (await refetchSession()).data ?? session;
      const latestSelectedKeys =
        latestSession?.items
          .filter((item) => item.selected && item.status !== 'error')
          .map((item) => item.key) ?? [];

      if (!latestSelectedKeys.length) return;

      setIsCommitDialogOpen(false);
      setDisplayedProgress(0);
      await commitImport.mutateAsync({
        selected_item_keys: latestSelectedKeys,
        mode: commitMode,
        create_missing_brand: createMissingBrand,
        create_missing_category: createMissingCategory,
        replace_catalog: replaceCatalog,
        default_tax_category_id: defaultTaxCategoryId || defaultTax?.id,
      });
      toast.info(
        'Import has started and will keep running in the background if you leave this page.',
        {
          duration: 6000,
        },
      );
    } catch (error) {
      toast.error(getErrorMessage(error, 'Import failed'));
    }
  }

  async function cancelCurrentSession() {
    if (!sessionId) return;
    try {
      const nextSession = await cancelImport.mutateAsync();
      setDisplayedProgress(nextSession.progress);
      setIsCancelDialogOpen(false);
      setEditingItem(null);
      setMappingDraft({});
      setSessionId(undefined);
      setUploadPanelKey((current) => current + 1);
      cancelledToastSessionIdRef.current = nextSession.id;
      toast.success('Import cancelled');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not cancel import'));
    }
  }

  return (
    <div className={`space-y-6 ${canReviewImport || isSessionCommitting ? 'pb-10 sm:pb-20' : ''}`}>
      <div>
        <div className="space-y-1">
          <div className="flex items-center gap-2 md:hidden">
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
      </div>

      <UploadPanel
        key={uploadPanelKey}
        isPending={createSession.isPending || isSessionWorking}
        isProcessing={isSessionProcessing || isSessionCommitting}
        processingLabel={
          isSessionCommitting
            ? `Import commit is running... ${visibleProgress}%${
                commitEtaLabel ? ` · ${commitEtaLabel}` : ''
              }`
            : undefined
        }
        disabledMessage={
          isSessionCommitting
            ? 'A product import commit is running. Wait for it to finish or cancel it before uploading another file.'
            : undefined
        }
        progress={visibleProgress}
        isCancelling={cancelImport.isPending}
        onFile={handleFile}
        onCancel={() => setIsCancelDialogOpen(true)}
      />

      {isSessionCommitting ? (
        <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="font-medium">Import is running in the background</div>
            <div className="text-xs font-medium uppercase text-blue-700">
              {commitEtaLabel ?? 'Estimating time left'}
            </div>
          </div>
          <p className="mt-1">
            You can leave this page and the commit will continue. Return to this import session to
            check progress, or use Cancel import to stop it intentionally.
          </p>
        </div>
      ) : null}

      <ConfirmDialog
        open={isCancelDialogOpen}
        onOpenChange={setIsCancelDialogOpen}
        title="Cancel import?"
        description="This will stop the queued or running product import. Any products already committed before cancellation will remain in the catalog."
        confirmText="Cancel import"
        cancelText="Keep running"
        onConfirm={cancelCurrentSession}
      />

      <Dialog open={isCommitDialogOpen} onOpenChange={setIsCommitDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl sm:p-7">
          <DialogHeader>
            <DialogTitle>Xác nhận import sản phẩm</DialogTitle>
            <DialogDescription>
              Chọn cách xử lý catalog trước khi hệ thống commit các sản phẩm đã chọn.
            </DialogDescription>
          </DialogHeader>

          <fieldset className="space-y-4" disabled={commitImport.isPending || isSessionCommitting}>
            <legend className="mb-2 text-sm font-medium text-foreground">Phương thức xử lý</legend>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-[15px] leading-relaxed transition-colors ${
                catalogImportMode === 'keep'
                  ? 'border-foreground bg-muted/50 ring-1 ring-foreground'
                  : 'border-border hover:border-foreground/40 hover:bg-muted/30'
              }`}
            >
              <input
                type="radio"
                name="catalog-import-mode"
                value="keep"
                checked={catalogImportMode === 'keep'}
                onChange={() => setCatalogImportMode('keep')}
                className="mt-1 size-4 shrink-0 accent-black"
              />
              <span>
                <span className="block font-medium text-foreground">
                  Chỉ import sản phẩm trong file
                </span>
                <span className="mt-1 block text-muted-foreground">
                  Hệ thống sẽ tạo mới hoặc cập nhật {selectedKeys.length} sản phẩm đã chọn. Các sản
                  phẩm hiện có nhưng không nằm trong file sẽ được giữ nguyên.
                </span>
              </span>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 text-[15px] leading-relaxed transition-colors ${
                catalogImportMode === 'replace'
                  ? 'border-red-500 bg-red-50 ring-1 ring-red-500'
                  : 'border-border hover:border-red-300 hover:bg-red-50/50'
              }`}
            >
              <input
                type="radio"
                name="catalog-import-mode"
                value="replace"
                checked={catalogImportMode === 'replace'}
                onChange={() => setCatalogImportMode('replace')}
                className="mt-1 size-4 shrink-0 accent-red-500"
              />
              <span className="text-red-500">
                <span className="block font-medium">
                  Thay thế catalog bằng file này (Phù hợp cho việc chạy lần đầu để xóa các sản phẩm
                  demo)
                </span>
                <span className="mt-1 block">
                  Hệ thống sẽ tạo mới hoặc cập nhật các sản phẩm đã chọn, sau đó xóa vĩnh viễn những
                  sản phẩm hiện có nhưng không nằm trong file Excel này. Các sản phẩm bị xóa sẽ
                  không thể khôi phục từ catalog.
                </span>
              </span>
            </label>
          </fieldset>

          <DialogFooter className="flex-row justify-end gap-2 sm:space-x-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCommitDialogOpen(false)}
              disabled={commitImport.isPending || isSessionCommitting}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => commitSelectedWithCatalogMode(catalogImportMode === 'replace')}
              disabled={commitImport.isPending || isSessionCommitting}
              className={
                catalogImportMode === 'replace'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : undefined
              }
            >
              {catalogImportMode === 'replace' ? 'Thay thế catalog' : 'Chỉ import'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {session && session.status !== 'cancelled' && (
        <>
          <SummaryPanel session={session} />
          {canReviewImport ? (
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
          ) : null}

          {canShowPreview ? (
            <>
              <div ref={previewSectionRef}>
                <PreviewTable
                  session={session}
                  isUpdating={updateItem.isPending}
                  isUpdatingSelection={updateSelection.isPending}
                  isReadOnly={!canReviewImport || isSessionCommitting}
                  onEdit={setEditingItem}
                  mappingDraft={mappingDraft}
                  updateMapping={updateMapping}
                  applyMapping={applyMapping}
                  restoreDefaultMapping={restoreDefaultMapping}
                  onMappingApplied={() => scrollToOffsetY(previewSectionRef.current)}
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
                  onSelectValidOnly={async () => {
                    if (!sessionId) return;
                    try {
                      await updateSelection.mutateAsync({ selected: false });
                      const validKeys =
                        session?.items
                          .filter((item) => item.status === 'valid')
                          .map((item) => item.key) ?? [];
                      if (validKeys.length > 0) {
                        await updateSelection.mutateAsync({ item_keys: validKeys, selected: true });
                      }
                      toast.success(`Selected only valid products (${validKeys.length})`);
                    } catch (error) {
                      toast.error(getErrorMessage(error, 'Could not update product selection'));
                    }
                  }}
                  onSelectOnly={async (itemKeys, count) => {
                    if (!sessionId) return;
                    try {
                      await updateSelection.mutateAsync({ selected: false });
                      if (itemKeys.length > 0) {
                        await updateSelection.mutateAsync({ item_keys: itemKeys, selected: true });
                      }
                      toast.success(`Selected only the filtered products (${count})`);
                    } catch (error) {
                      toast.error(getErrorMessage(error, 'Could not update product selection'));
                    }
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

      {canReviewImport || isSessionCommitting ? (
        <div className="sm:fixed sm:bottom-4 sm:right-6 sm:z-30 sm:w-auto">
          <div className="flex flex-col gap-3 rounded-xl border bg-background/95 p-3 shadow-xl backdrop-blur sm:flex-row sm:items-center">
            <div className="min-w-40 px-1">
              <div className="text-sm font-semibold text-foreground" aria-live="polite">
                {isSessionCommitting
                  ? `Importing ${visibleProgress}%`
                  : `${selectedKeys.length} products selected`}
              </div>
              <div className="text-xs text-muted-foreground">
                {isSessionCommitting
                  ? commitEtaLabel || 'Import is running in the background'
                  : 'Review complete? Start the import from here.'}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={commitSelected}
                size="lg"
                className="flex-1 justify-center sm:flex-none"
                disabled={
                  !selectedKeys.length ||
                  isSavingSelection ||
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
                {isSavingSelection
                  ? 'Saving selection...'
                  : isSessionCommitting
                    ? `Saving... ${visibleProgress}%`
                    : commitActionLabel}
              </Button>

              {isSessionCommitting ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={cancelImport.isPending}
                  onClick={() => setIsCancelDialogOpen(true)}
                >
                  {cancelImport.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="mr-2 h-4 w-4" />
                  )}
                  Cancel
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function getInitialDisplayedProgress(session: ProductImportSession, sessionProgress: number) {
  if (session.status === 'queued') return Math.max(sessionProgress, 3);
  if (session.status === 'processing') return Math.max(sessionProgress, 8);
  if (session.status === 'committing') return sessionProgress;
  if (session.status === 'ready' || session.status === 'committed') return 100;
  if (session.status === 'failed') return 100;
  return sessionProgress;
}

function getCommitEtaLabel(session: ProductImportSession | undefined, progress: number) {
  const seconds = getCommitEtaSeconds(session, progress);
  if (!seconds) return undefined;
  return `${formatDuration(seconds)} left`;
}

function getCommitEtaSeconds(session: ProductImportSession | undefined, progress: number) {
  if (session?.status !== 'committing' || !session.commit_started_at) return undefined;

  const startedAt = Date.parse(session.commit_started_at);
  if (!Number.isFinite(startedAt)) return undefined;

  const elapsedSeconds = Math.max(0, (Date.now() - startedAt) / 1000);
  const effectiveProgress = Math.max(0, Math.min(99, progress));
  if (elapsedSeconds < 8 || effectiveProgress < 8) return undefined;

  return Math.max(1, Math.round((elapsedSeconds * (100 - effectiveProgress)) / effectiveProgress));
}

function formatDuration(totalSeconds: number) {
  const seconds = Math.max(1, Math.round(totalSeconds));
  if (seconds < 60) return `~${seconds}s`;

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `~${minutes}m`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes ? `~${hours}h ${remainingMinutes}m` : `~${hours}h`;
}
