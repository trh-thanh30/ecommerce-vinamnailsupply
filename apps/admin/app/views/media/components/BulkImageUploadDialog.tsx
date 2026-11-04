'use client';

import { UploadPanel } from '@/app/components/ui/upload-input';
import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@repo/ui/tabs';
import { format } from 'date-fns';
import { ArrowLeft, Copy, Download, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import ExcelJS from 'exceljs';

type UploadedMediaRow = {
  id: string;
  fileName: string;
  url: string;
  size: number;
};

type BulkImageUploadDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const MAX_IMAGE_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_MIME_TYPES = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'image/svg+xml': ['.svg'],
};
const ALLOWED_IMAGE_TYPES_LABEL = 'Allowed types: JPG, JPEG, PNG, GIF, WebP, SVG.';

export function BulkImageUploadDialog({ open, onOpenChange }: BulkImageUploadDialogProps) {
  const [uploadedRows, setUploadedRows] = useState<UploadedMediaRow[]>([]);
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'links'>('upload');
  const uploadAssetMutation = useUploadAsset({ showSuccessToast: false });
  const toast = useToast();
  const uploadedUrls = useMemo(() => uploadedRows.map((row) => row.url), [uploadedRows]);

  const handleBulkUpload = async (selectedFiles: File[]) => {
    const files = selectedFiles.filter((file) => file.type.startsWith('image/'));

    if (!files.length) {
      toast.error('Please choose at least one image file.');
      return;
    }

    setIsBulkUploading(true);
    const nextRows: UploadedMediaRow[] = [];
    let failedCount = 0;

    for (const file of files) {
      try {
        const uploaded = await uploadAssetMutation.mutateAsync({
          file,
          params: { type: 'IMAGE', folder: 'products/manual' },
        });
        const asset = uploaded.data;
        if (asset?.url) {
          nextRows.push({
            id: asset.id,
            fileName: asset.original_name || file.name,
            url: asset.url,
            size: asset.size || file.size,
          });
        } else {
          failedCount += 1;
        }
      } catch {
        failedCount += 1;
      }
    }

    setUploadedRows((current) => [...nextRows, ...current]);
    setIsBulkUploading(false);
    if (nextRows.length) {
      setActiveTab('links');
    }

    if (nextRows.length) {
      toast.success(`Uploaded ${nextRows.length} image${nextRows.length > 1 ? 's' : ''}.`);
    }
    if (failedCount) {
      toast.error(`${failedCount} image${failedCount > 1 ? 's' : ''} failed to upload.`);
    }
  };

  const copyText = async (text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(successMessage);
    } catch {
      toast.error('Failed to copy link.');
    }
  };

  const handleCopyAll = () => {
    if (!uploadedUrls.length) return;
    copyText(uploadedUrls.join('\n'), 'Copied all image links.');
  };

  const handleExportExcel = async () => {
    if (!uploadedRows.length) return;

    const exportedAt = format(new Date(), 'yyyy-MM-dd HH:mm');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Ecommerce Admin';
    workbook.created = new Date();
    workbook.title = 'Uploaded Product Image Links';
    workbook.subject = 'Product image asset URLs';

    const worksheet = workbook.addWorksheet('Image Links');
    worksheet.addRows([
      ['Uploaded Product Image Links'],
      [`Exported at: ${exportedAt}`],
      [`Total images: ${uploadedRows.length}`],
      [],
      ['No.', 'File name', 'Size (KB)', 'Image URL'],
      ...uploadedRows.map((row, index) => [
        index + 1,
        row.fileName,
        Number((row.size / 1024).toFixed(1)),
        row.url,
      ]),
    ]);

    worksheet.columns = [
      { key: 'number', width: 8 },
      { key: 'fileName', width: 42 },
      { key: 'size', width: 12 },
      { key: 'url', width: 120 },
    ];
    worksheet.getRow(1).height = 24;
    worksheet.getRow(2).height = 18;
    worksheet.getRow(3).height = 18;
    worksheet.getRow(4).height = 8;
    worksheet.getRow(5).height = 22;
    worksheet.views = [{ state: 'frozen', ySplit: 5 }];
    worksheet.autoFilter = `A5:D${uploadedRows.length + 5}`;
    worksheet.mergeCells('A1:D1');

    uploadedRows.forEach((row, index) => {
      const cell = worksheet.getCell(index + 6, 4);
      cell.value = { text: row.url, hyperlink: row.url, tooltip: `Open ${row.fileName}` };
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `uploaded-product-images-${format(new Date(), 'yyyyMMdd-HHmm')}.xlsx`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
    toast.success('Exported Excel file.');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-h-dvh w-screen min-w-0 max-w-none flex-col overflow-x-hidden overflow-y-auto rounded-none p-4 sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-1.5rem)] sm:max-w-6xl sm:rounded-lg sm:p-6">
        <DialogHeader className="min-w-0 shrink-0 pr-6 text-left">
          <DialogTitle className="break-words leading-snug">Bulk Product Image Upload</DialogTitle>
          <DialogDescription className="break-words">
            Upload product images to VPS asset storage, then copy these URLs into product import
            Excel columns.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as typeof activeTab)}
          className="min-w-0 shrink-0"
        >
          <TabsList>
            <TabsTrigger value="upload">Upload</TabsTrigger>
            <TabsTrigger value="links" disabled={!uploadedRows.length}>
              Links
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-4 min-w-0">
            <UploadPanel
              title="Upload Images"
              icon={ImageIcon}
              isPending={isBulkUploading}
              isProcessing={false}
              progress={0}
              maxSize={MAX_IMAGE_UPLOAD_SIZE_BYTES}
              accept={ALLOWED_IMAGE_MIME_TYPES}
              multiple
              idleLabel="Drag images here or click to choose"
              activeLabel="Drop images here"
              pendingLabel="Uploading..."
              chooseButtonLabel="Choose images"
              supportLabel={`${ALLOWED_IMAGE_TYPES_LABEL} Multiple files are allowed. Max size: 10 MB per image.`}
              onFile={() => undefined}
              onFiles={handleBulkUpload}
            />
          </TabsContent>

          <TabsContent value="links" className="mt-4 min-w-0">
            {uploadedRows.length > 0 ? (
              <section className="min-w-0 space-y-3">
                <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold">Uploaded links</h3>
                    <p className="text-xs text-muted-foreground">
                      Paste these links into Main image, Gallery images, or variant Image URL
                      columns.
                    </p>
                  </div>
                  <div className="grid min-w-0 grid-cols-3 gap-2 sm:flex sm:flex-wrap">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-w-0 gap-1 px-2 text-xs sm:gap-2 sm:px-3 sm:text-sm"
                      aria-label="Back to Upload"
                      onClick={() => setActiveTab('upload')}
                      disabled={isBulkUploading}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span className="sm:hidden">Back</span>
                      <span className="hidden sm:inline">Back to Upload</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-w-0 gap-1 px-2 text-xs sm:gap-2 sm:px-3 sm:text-sm"
                      aria-label="Copy All Links"
                      onClick={handleCopyAll}
                      disabled={isBulkUploading}
                    >
                      <Copy className="h-4 w-4" />
                      <span className="sm:hidden">Copy All</span>
                      <span className="hidden sm:inline">Copy All Links</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-w-0 gap-1 px-2 text-xs sm:gap-2 sm:px-3 sm:text-sm"
                      aria-label="Export Excel"
                      onClick={handleExportExcel}
                      disabled={isBulkUploading}
                    >
                      <Download className="h-4 w-4" />
                      <span className="sm:hidden">Excel</span>
                      <span className="hidden sm:inline">Export Excel</span>
                    </Button>
                  </div>
                </div>

                <div
                  role="region"
                  aria-label="Uploaded image links"
                  tabIndex={0}
                  className="max-h-72 min-w-0 overflow-auto rounded-lg border"
                >
                  <div className="min-w-[640px]">
                    <div className="sticky top-0 z-10 grid grid-cols-[64px_minmax(140px,1fr)_minmax(180px,2fr)_40px] gap-3 border-b bg-background px-3 py-2 text-xs font-medium uppercase text-muted-foreground">
                      <span>Preview</span>
                      <span>File</span>
                      <span>Asset link</span>
                      <span className="text-right">Copy</span>
                    </div>
                    <div>
                      {uploadedRows.map((row) => (
                        <div
                          key={row.id}
                          className="grid grid-cols-[64px_minmax(140px,1fr)_minmax(180px,2fr)_40px] items-center gap-3 border-b px-3 py-2 font-normal text-foreground/70 last:border-b-0"
                        >
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noreferrer"
                            className="relative block h-12 w-12 overflow-hidden rounded-md border bg-surface-subtle"
                            title={`Open ${row.fileName}`}
                          >
                            <Image
                              src={row.url}
                              alt={row.fileName}
                              fill
                              unoptimized
                              sizes="48px"
                              className="object-cover"
                            />
                          </a>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {row.fileName}
                            </p>
                            <p className="text-xs text-foreground/70">
                              {(row.size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noreferrer"
                            className="min-w-0 truncate text-sm underline-offset-2 hover:underline"
                          >
                            {row.url}
                          </a>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            aria-label={`Copy link for ${row.fileName}`}
                            title={`Copy link for ${row.fileName}`}
                            onClick={() => copyText(row.url, 'Copied image link.')}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ) : (
              <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                Upload images first to see generated links.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
