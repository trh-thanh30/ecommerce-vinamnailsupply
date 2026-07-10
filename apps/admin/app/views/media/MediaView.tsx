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
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Media Library</h1>
          <p className="text-muted-foreground">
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
                <Skeleton key={i} className="aspect-square rounded-xl" />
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
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border border-dashed rounded-xl bg-muted/5">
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
    <div className="group relative aspect-square overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-300 hover:border-primary/50 hover:shadow-md">
      {isImage ? (
        <Image
          src={asset.url}
          alt={asset.original_name}
          fill
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <div className="flex flex-col items-center justify-center h-full space-y-3 p-4 bg-muted/20">
          <div className="p-3 bg-background rounded-full shadow-inner">
            <FileIcon className="size-8 text-muted-foreground" />
          </div>
          <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest text-center truncate w-full">
            {asset.mime_type?.split('/')[1] || asset.type}
          </span>
        </div>
      )}

      {/* Badge based on type */}
      <div className="absolute top-2 left-2 flex gap-1">
        {asset.type === 'THUMBNAIL' && (
          <span className="rounded-full border border-amber-200/60 bg-amber-50/75 px-1.5 py-[2px] text-[7px] font-semibold tracking-[0.12em] text-amber-700 shadow-sm backdrop-blur-sm">
            THUMB
          </span>
        )}
        {asset.type === 'BANNER' && (
          <span className="rounded-full border border-fuchsia-200/60 bg-fuchsia-50/75 px-1.5 py-[2px] text-[7px] font-semibold tracking-[0.12em] text-fuchsia-700 shadow-sm backdrop-blur-sm">
            BANNER
          </span>
        )}
        {asset.uploaded_by_id && (
          <span className="rounded-full border border-sky-200/60 bg-sky-50/75 px-1.5 py-[2px] text-[7px] font-semibold uppercase tracking-[0.12em] text-sky-700 shadow-sm backdrop-blur-sm">
            User
          </span>
        )}
      </div>

      {/* Overlay Actions */}
      <div className="absolute inset-0 flex flex-col justify-between bg-black/60 p-3 opacity-100 transition-all duration-300 backdrop-blur-[2px] md:items-center md:justify-center md:gap-3 md:p-0 md:opacity-0 md:group-hover:opacity-100">
        <div className="flex justify-end gap-2 md:justify-center">
          <Button
            size="icon-xs"
            variant="secondary"
            className="rounded-full h-8 w-8"
            aria-label={`Copy link for ${asset.original_name}`}
            title={`Copy link for ${asset.original_name}`}
            onClick={handleCopyLink}
          >
            <Copy className="size-3.5" />
          </Button>
          <Button
            size="icon-xs"
            variant="secondary"
            className="rounded-full h-8 w-8"
            aria-label={`Open ${asset.original_name}`}
            title={`Open ${asset.original_name}`}
            onClick={() => window.open(asset.url, '_blank')}
          >
            <ExternalLink className="size-3.5" />
          </Button>
          <Button
            size="icon-xs"
            variant="destructive"
            className="rounded-full h-8 w-8"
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
        <div className="mt-auto text-[10px] text-white/90 md:mt-0 md:px-3 md:text-center">
          {asset.folder === 'products/manual' && (
            <div className="mb-1 flex justify-start md:justify-center">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50/80 px-1.5 py-[2px] text-[7px] font-semibold uppercase tracking-[0.12em] text-emerald-700 shadow-sm backdrop-blur-sm">
                <CheckCircle2 className="h-2.5 w-2.5" />
                Product
              </span>
            </div>
          )}
          <p className="truncate font-bold uppercase tracking-tight md:w-28">
            {asset.original_name}
          </p>
          <p className="mt-0.5 opacity-70">{format(new Date(asset.created_at), 'MMM d, yyyy')}</p>
          <p className="opacity-50">{(asset.size / 1024).toFixed(1)} KB</p>
        </div>
      </div>
    </div>
  );
}
