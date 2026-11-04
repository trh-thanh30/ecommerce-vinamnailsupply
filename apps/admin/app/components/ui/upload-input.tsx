import { cn } from '@/lib/utils';
import { Badge } from '@/app/components/Badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { FileSpreadsheet, Loader2, Upload, XCircle } from 'lucide-react';
import type { ComponentType } from 'react';
import { useDropzone, type Accept } from 'react-dropzone';

export function UploadPanel({
  title = 'Upload Excel',
  icon: Icon = FileSpreadsheet,
  isPending,
  isProcessing,
  progress,
  maxSize,
  accept = {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/vnd.ms-excel': ['.xls'],
  },
  multiple = false,
  idleLabel = 'Drag Excel here or click to choose',
  activeLabel = 'Drop the Excel file here',
  pendingLabel = 'Uploading...',
  processingBaseLabel = 'Processing import file...',
  chooseButtonLabel = 'Choose file',
  supportLabel = 'Supports .xlsx and .xls files',
  isCancelling,
  processingLabel,
  disabledMessage,
  onFile,
  onFiles,
  onCancel,
}: {
  title?: string;
  icon?: ComponentType<{ className?: string }>;
  isPending: boolean;
  isProcessing: boolean;
  progress: number;
  maxSize?: number;
  accept?: Accept;
  multiple?: boolean;
  idleLabel?: string;
  activeLabel?: string;
  pendingLabel?: string;
  processingBaseLabel?: string;
  chooseButtonLabel?: string;
  supportLabel?: string;
  isCancelling?: boolean;
  processingLabel?: string;
  disabledMessage?: string;
  onFile: (file?: File) => void;
  onFiles?: (files: File[]) => void;
  onCancel?: () => void;
}) {
  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    multiple,
    accept,
    maxSize,
    disabled: isPending || isProcessing,
    onDrop: (files) => {
      onFiles?.(files);
      onFile(files[0]);
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-5 w-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          {...getRootProps()}
          className={cn(
            'flex min-h-100 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed bg-surface-subtle p-6 text-center transition-colors',
            isDragActive && 'border-primary bg-surface-subtle',
            (isPending || isProcessing) && 'cursor-not-allowed opacity-70',
          )}
        >
          <input {...getInputProps()} />
          <Upload className="mb-3 h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">
            {processingLabel
              ? processingLabel
              : isProcessing
                ? `${processingBaseLabel} ${progress}%`
                : isPending
                  ? pendingLabel
                  : isDragActive
                    ? activeLabel
                    : idleLabel}
          </div>
          <Button type="button" className="mt-4" disabled={isPending || isProcessing}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            {isProcessing ? 'Processing...' : isPending ? pendingLabel : chooseButtonLabel}
            {isProcessing ? ` ${progress}%` : ''}
          </Button>
          {isProcessing && onCancel ? (
            <Button
              type="button"
              variant="outline"
              className="mt-3"
              disabled={isCancelling}
              onClick={(event) => {
                event.stopPropagation();
                onCancel();
              }}
            >
              {isCancelling ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="mr-2 h-4 w-4" />
              )}
              Cancel processing
            </Button>
          ) : null}
          <div className="mt-2 text-xs text-muted-foreground">{supportLabel}</div>
          {disabledMessage ? (
            <div className="mt-2 max-w-xl text-xs text-muted-foreground">{disabledMessage}</div>
          ) : null}
          {acceptedFiles.length > 0 && (
            <Badge variant="secondary" className="mt-3 max-w-full">
              <span className="block min-w-0 max-w-full truncate">
                {acceptedFiles.length === 1
                  ? acceptedFiles[0]?.name
                  : `${acceptedFiles.length} files selected`}
              </span>
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
