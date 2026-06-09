'use client';

import { Column } from '@/app/components/data-table/data-table';
import { UploadPanel } from '@/app/components/ui/upload-input';
import {
  categoryImportKeys,
  type CategoryImportColumnMapping,
  type CategoryImportDraftItem,
} from '@/app/features/category-import/api/category-import.api';
import {
  useCategoryImportSession,
  useCommitCategoryImport,
  useCreateCategoryImportSession,
  useUpdateCategoryImportMapping,
  useUpdateCategoryImportSelection,
} from '@/app/features/category-import/hooks/use-category-import';
import { useOffsetScrollY } from '@/app/hooks/use-offset-scroll-y';
import { CommitOptionsPanel } from '@/app/views/products/components/CommitOptionsPanel';
import { ImportSummaryPanel } from '@/app/views/products/components/StatsImport';
import {
  ImportPreviewTable,
  type ImportPreviewStatus,
} from '@/app/views/products/components/TablePreviewImport';
import { useToast } from '@repo/shared';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Checkbox } from '@repo/ui/checkbox';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Layers3, Loader2, Shapes, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const MAPPING_FIELDS: Array<{ key: keyof CategoryImportColumnMapping; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'full_path', label: 'Full path' },
  { key: 'parent_path', label: 'Parent path' },
  { key: 'slug', label: 'Slug' },
  { key: 'description', label: 'Description' },
  { key: 'image_url', label: 'Image URL' },
  { key: 'sort_order', label: 'Sort order' },
  { key: 'is_active', label: 'Active' },
];

export function CategoryImportView() {
  const toast = useToast();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sessionId, setSessionId] = useState<string | undefined>();
  const { data: session } = useCategoryImportSession(sessionId);
  const [mappingDraft, setMappingDraft] = useState<CategoryImportColumnMapping>({});
  const [mode, setMode] = useState<'create_only' | 'upsert' | 'skip_existing'>('upsert');
  const previewSectionRef = useRef<HTMLDivElement | null>(null);
  const scrollToOffsetY = useOffsetScrollY(88);
  const [createMissingParents, setCreateMissingParents] = useState(true);
  const createSession = useCreateCategoryImportSession();
  const updateMapping = useUpdateCategoryImportMapping(sessionId ?? '');
  const updateSelection = useUpdateCategoryImportSelection(sessionId ?? '');
  const commitImport = useCommitCategoryImport(sessionId ?? '');

  const prevStatusRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!session) return;

    if (session.status === 'committed' && prevStatusRef.current === 'committing') {
      const result = session.commit_result;

      toast.success(
        result
          ? `Import complete: ${result.created} created, ${result.updated} updated, ${result.skipped} skipped`
          : 'Import complete',
      );
      router.push('/categories');
    }

    if (session.status === 'failed' && prevStatusRef.current === 'committing') {
      toast.error(session.error || 'Import failed');
    }

    prevStatusRef.current = session.status;
  }, [session, toast, router]);

  const selectedKeys = useMemo(
    () =>
      session?.items
        .filter((item) => item.selected && item.status !== 'error')
        .map((item) => item.key) ?? [],
    [session?.items],
  );

  const isCommitting = session?.status === 'committing';
  const isBusy =
    createSession.isPending || updateMapping.isPending || commitImport.isPending || isCommitting;

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    try {
      const nextSession = await createSession.mutateAsync(file);
      setSessionId(nextSession.id);
      setMappingDraft(nextSession.mapping);
      toast.success('Category import preview created');

      const scrollToPreview = () => {
        window.requestAnimationFrame(() => {
          scrollToOffsetY(previewSectionRef.current);
        });
      };
      window.setTimeout(scrollToPreview, 300);
      window.setTimeout(scrollToPreview, 700);
    } catch (error: unknown) {
      toast.error(errorMessage(error, 'Failed to create category import'));
    }
  };

  const applyMapping = async () => {
    if (!sessionId) return;
    try {
      await updateMapping.mutateAsync(mappingDraft);
      toast.success('Mapping updated');
    } catch (error: unknown) {
      toast.error(errorMessage(error, 'Failed to update mapping'));
    }
  };

  const updateSelected = useCallback(
    async (keys: string[]) => {
      if (!session) return;
      const optimistic = {
        ...session,
        items: session.items.map((item) => ({
          ...item,
          selected: item.status !== 'error' && keys.includes(item.key),
        })),
      };
      queryClient.setQueryData(categoryImportKeys.session(session.id), optimistic);
      try {
        await updateSelection.mutateAsync(keys);
      } catch (error: unknown) {
        toast.error(errorMessage(error, 'Failed to update selection'));
        queryClient.setQueryData(categoryImportKeys.session(session.id), session);
      }
    },
    [session, queryClient, toast, updateSelection],
  );

  const updateSelectedKeys = useCallback(
    (keys: string[], selected: boolean) => {
      if (!session) return;
      const current = new Set(selectedKeys);
      keys.forEach((key) => {
        if (selected) current.add(key);
        else current.delete(key);
      });
      void updateSelected([...current]);
    },
    [selectedKeys, session, updateSelected],
  );

  const columns = useMemo<Array<Column<CategoryImportDraftItem>>>(
    () => [
      {
        header: 'Use',
        className: 'w-12',
        cell: (item) => (
          <Checkbox
            checked={item.selected}
            disabled={
              item.status === 'error' ||
              updateSelection.isPending ||
              commitImport.isPending ||
              isCommitting
            }
            onCheckedChange={(checked) => updateSelectedKeys([item.key], Boolean(checked))}
          />
        ),
      },
      {
        header: 'Status',
        cell: (item) => (
          <Badge variant={statusVariant(item.status)}>{formatImportStatus(item)}</Badge>
        ),
      },
      {
        header: 'Name',
        className: 'min-w-[220px] font-medium',
        cell: (item) => item.category.name || '-',
      },
      {
        header: 'Parent path',
        className: 'min-w-[180px]',
        cell: (item) => item.category.parent_path || 'Root',
      },
      {
        header: 'Slug',
        cell: (item) => item.category.slug || '-',
      },
      {
        header: 'Image',
        className: 'min-w-[220px]',
        cell: (item) => item.category.image_url || '-',
      },
      {
        header: 'Issues',
        className: 'min-w-[260px]',
        cell: (item) => <CategoryIssueList item={item} />,
      },
    ],
    [commitImport.isPending, isCommitting, updateSelectedKeys, updateSelection.isPending],
  );

  const commit = async () => {
    if (!sessionId) return;
    try {
      await commitImport.mutateAsync({
        selected_item_keys: selectedKeys,
        mode,
        create_missing_parents: createMissingParents,
      });
      toast.info('Import started in the background...');
    } catch (error: unknown) {
      toast.error(errorMessage(error, 'Failed to commit category import'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="h-8 px-2">
              <Link href="/categories">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Categories
              </Link>
            </Button>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Import categories</h1>
          <p className="text-sm text-muted-foreground">
            Upload Excel, review mapped categories, then commit only selected valid rows.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Button
            size="lg"
            disabled={!session || !selectedKeys.length || isBusy || updateSelection.isPending}
            onClick={commit}
          >
            {commitImport.isPending || isCommitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Create/Update Category
          </Button>
        </div>
      </div>

      <UploadPanel
        isPending={createSession.isPending}
        isProcessing={isBusy}
        progress={session?.progress ?? 0}
        onFile={handleFileChange}
      />

      {session ? (
        <>
          <ImportSummaryPanel
            metrics={[
              { label: 'Rows', value: session.summary.total_rows, icon: Layers3 },
              { label: 'Categories', value: session.summary.total_categories, icon: Shapes },
              { label: 'Selected', value: session.summary.selected_categories, icon: CheckCircle2 },
              {
                label: 'Warnings',
                value: session.summary.warning_categories,
                icon: CheckCircle2,
                tone: session.summary.warning_categories > 0 ? 'warning' : 'neutral',
              },
              {
                label: 'Errors',
                value: session.summary.error_categories,
                icon: XCircle,
                tone: session.summary.error_categories > 0 ? 'error' : 'neutral',
              },
            ]}
          />

          <CommitOptionsPanel
            mode={mode}
            onModeChange={setMode}
            extraOptions={
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={createMissingParents}
                  onCheckedChange={(checked) => setCreateMissingParents(Boolean(checked))}
                />
                Auto-create parents
              </label>
            }
          />

          <div ref={previewSectionRef}>
            <ImportPreviewTable
              items={session.items}
              headers={session.headers}
              columns={columns}
              emptyMessage="No categories found in this import."
              searchPlaceholder="Search imported categories..."
              mappingDraft={mappingDraft}
              mappingFields={MAPPING_FIELDS}
              statusCounts={{
                valid: session.summary.valid_categories,
                warning: session.summary.warning_categories,
                error: session.summary.error_categories,
              }}
              isUpdating={updateMapping.isPending}
              isUpdatingSelection={updateSelection.isPending}
              setMappingDraft={setMappingDraft}
              applyMapping={applyMapping}
              onBulkSelect={updateSelectedKeys}
              onSelectValidOnly={() => {
                void updateSelected(
                  session.items.filter((item) => item.status === 'valid').map((item) => item.key),
                );
              }}
              onSelectOnly={(keys) => {
                void updateSelected(keys);
              }}
              searchValues={(item) => [
                item.category.name,
                item.category.slug,
                item.category.full_path,
                item.category.parent_path,
                item.category.image_url,
                item.status,
              ]}
              renderMobileCard={(item) => (
                <CategoryImportMobileCard
                  item={item}
                  disabled={updateSelection.isPending || commitImport.isPending}
                  onSelect={updateSelectedKeys}
                />
              )}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function statusVariant(status: ImportPreviewStatus) {
  if (status === 'valid') return 'success';
  if (status === 'warning') return 'warning';
  return 'error';
}

function formatImportStatus(item: CategoryImportDraftItem) {
  const status = item.status;
  if (status === 'valid') return 'Valid';
  if (status === 'warning') return 'Warning';
  if (status === 'error') return 'Error';
  return status;
}

function CategoryIssueList({ item }: { item: CategoryImportDraftItem }) {
  const issues = [...item.errors, ...item.warnings];

  if (!issues.length) {
    return <span className="text-xs text-muted-foreground">Ready</span>;
  }

  return (
    <div className="space-y-1 text-xs">
      {issues.map((issue, index) => (
        <div
          key={`${issue.code}-${index}`}
          className={issue.level === 'error' ? 'text-destructive' : 'text-amber-700'}
        >
          {issue.message}
        </div>
      ))}
    </div>
  );
}

function CategoryImportMobileCard({
  item,
  disabled,
  onSelect,
}: {
  item: CategoryImportDraftItem;
  disabled: boolean;
  onSelect: (keys: string[], selected: boolean) => void;
}) {
  return (
    <div className="rounded-md border bg-background p-3">
      <div className="flex min-w-0 items-start gap-3">
        <Checkbox
          checked={item.selected}
          disabled={disabled || item.status === 'error'}
          onCheckedChange={(checked) => onSelect([item.key], Boolean(checked))}
          className="mt-1"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="break-words text-sm font-medium">{item.category.name || '-'}</div>
          <div className="truncate text-[11px] font-mono uppercase tracking-[0.16em] text-muted-foreground">
            SLUG: {item.category.slug || '-'}
          </div>
        </div>
        <Badge variant={statusVariant(item.status)} className="shrink-0">
          {formatImportStatus(item)}
        </Badge>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="min-w-0 rounded-md bg-muted/30 px-3 py-2">
          <div className="text-muted-foreground">Parent</div>
          <div className="truncate font-medium">{item.category.parent_path || 'Root'}</div>
        </div>
        <div className="min-w-0 rounded-md bg-muted/30 px-3 py-2">
          <div className="text-muted-foreground">Image</div>
          <div className="truncate font-medium">{item.category.image_url || '-'}</div>
        </div>
      </div>
      <div className="mt-3 border-t pt-3">
        <CategoryIssueList item={item} />
      </div>
    </div>
  );
}
