'use client';

import { useDeleteAsset, useInfiniteAssetsQuery } from '@/app/features/assets/hooks/use-assets';
import { BulkImageUploadDialog } from '@/app/views/media/components/BulkImageUploadDialog';
import { type Asset } from '@repo/shared';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Button } from '@repo/ui/button';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  FileIcon,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { Skeleton } from '@repo/ui/skeleton';
import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { useToast } from '@repo/shared';

export default function MediaView() {
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteAssetsQuery({ limit: 10 });
  const deleteAssetMutation = useDeleteAsset();
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleDeleteAsset = (asset: Asset) => {
    setAssetToDelete(asset);
  };

  // Flatten the pages into a single data array
  const assetList = data?.pages.flatMap((page) => page.data?.data || []) || [];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Media Library</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload product images first, copy their asset links, then paste those links into the
            product import Excel file.
          </p>
        </div>
        <Button type="button" onClick={() => setIsUploadDialogOpen(true)}>
          <Upload className="h-4 w-4" />
          Upload Images
        </Button>
      </div>

      <BulkImageUploadDialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen} />

      <Card className="border-none shadow-none bg-transparent">
        <CardHeader className="px-0">
          <CardTitle className="text-xl">Asset Gallery</CardTitle>
          <CardDescription>
            Showing {assetList.length} assets. Product import accepts these URLs in the image
            columns.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {isLoading && assetList.length === 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5 xl:grid-cols-6">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-border/70">
                  <Skeleton className="aspect-square rounded-none" />
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-2/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <div className="grid grid-cols-3 gap-1 border-t p-1">
                    {Array.from({ length: 3 }).map((_, actionIndex) => (
                      <Skeleton key={actionIndex} className="h-10" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : assetList.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5 xl:grid-cols-6">
                {assetList.map((asset) => (
                  <AssetItem
                    key={asset.id}
                    asset={asset}
                    onDelete={() => handleDeleteAsset(asset)}
                    isDeleting={deleteAssetMutation.isPending}
                  />
                ))}
              </div>

              {/* Intersection Observer Sentinel */}
              <div ref={observerTarget} className="h-20 flex items-center justify-center mt-6">
                {(isFetchingNextPage || hasNextPage) && (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="size-6 animate-spin text-primary" />
                    <p className="text-xs text-muted-foreground animate-pulse">
                      Loading more assets...
                    </p>
                  </div>
                )}
                {!hasNextPage && assetList.length > 0 && (
                  <p className="text-xs text-muted-foreground">No more assets to load.</p>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border border-dashed rounded-xl bg-surface-subtle">
              <ImageIcon className="size-16 mb-4 opacity-10" />
              <p className="text-lg font-medium">No assets found</p>
              <p className="text-sm">
                Assets will appear here when you upload product images or banners.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!assetToDelete}
        onOpenChange={(open) => !open && setAssetToDelete(null)}
        title="Delete Asset"
        description={`Are you sure you want to delete "${assetToDelete?.original_name}"? This action cannot be undone.`}
        onConfirm={() => {
          if (assetToDelete) deleteAssetMutation.mutate(assetToDelete.id);
        }}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}

interface AssetItemProps {
  asset: Asset;
  onDelete: () => void;
  isDeleting: boolean;
}

function AssetItem({ asset, onDelete, isDeleting }: AssetItemProps) {
  const isImage = ['IMAGE', 'THUMBNAIL', 'BANNER'].includes(asset.type);
  const toast = useToast();

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(asset.url);
      toast.success('Copied asset link.');
    } catch {
      toast.error('Failed to copy asset link.');
    }
  };

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/70 bg-background">
      <div className="relative aspect-square w-full overflow-hidden bg-surface-subtle">
        {isImage ? (
          <Image
            src={asset.url}
            alt={asset.original_name}
            fill
            unoptimized
            className="object-contain"
            sizes="(max-width: 639px) 50vw, (max-width: 767px) 33vw, (max-width: 1023px) 25vw, (max-width: 1279px) 20vw, 17vw"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-3">
            <FileIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <span className="w-full truncate text-center text-xs text-muted-foreground">
              {asset.mime_type?.split('/')[1] || asset.type}
            </span>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-2 p-3">
        <p
          className="line-clamp-2 text-xs font-medium leading-5 text-foreground [overflow-wrap:anywhere]"
          title={asset.original_name}
        >
          {asset.original_name}
        </p>
        <div className="space-y-0.5 text-xs leading-5 text-muted-foreground">
          <time dateTime={new Date(asset.created_at).toISOString()}>
            {format(new Date(asset.created_at), 'd MMM yyyy')}
          </time>
          <p className="tabular-nums">{(asset.size / 1024).toFixed(1)} KB</p>
        </div>
        <div className="flex flex-wrap items-center gap-1 text-[10px] font-medium leading-4">
          {asset.type === 'THUMBNAIL' && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">Thumb</span>
          )}
          {asset.type === 'BANNER' && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">Banner</span>
          )}
          {asset.uploaded_by_id && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">User</span>
          )}
          {asset.folder === 'products/manual' && (
            <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Product
            </span>
          )}
        </div>
      </div>

      <div className="mt-auto grid grid-cols-3 gap-1 border-t border-border/70 p-1">
        <Button
          size="icon-xs"
          variant="ghost"
          className="h-10 w-full min-w-0"
          aria-label={`Copy link for ${asset.original_name}`}
          title={`Copy link for ${asset.original_name}`}
          onClick={handleCopyLink}
        >
          <Copy className="size-3.5" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          className="h-10 w-full min-w-0"
          aria-label={`Open ${asset.original_name}`}
          title={`Open ${asset.original_name}`}
          onClick={() => window.open(asset.url, '_blank', 'noopener,noreferrer')}
        >
          <ExternalLink className="size-3.5" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          className="h-10 w-full min-w-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label={`Delete ${asset.original_name}`}
          title={`Delete ${asset.original_name}`}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
        </Button>
      </div>
    </article>
  );
}
