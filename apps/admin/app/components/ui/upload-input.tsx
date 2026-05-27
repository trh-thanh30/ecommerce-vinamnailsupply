import { cn } from '@/lib/utils';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { FileSpreadsheet, Loader2, Upload } from 'lucide-react';
import { useDropzone } from 'react-dropzone';

export function UploadPanel({
  isPending,
  isProcessing,
  progress,
  onFile,
}: {
  isPending: boolean;
  isProcessing: boolean;
  progress: number;
  onFile: (file?: File) => void;
}) {
  const { getRootProps, getInputProps, isDragActive, acceptedFiles } = useDropzone({
    multiple: false,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    disabled: isPending,
    onDrop: (files) => onFile(files[0]),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <FileSpreadsheet className="h-5 w-5" />
          Upload Excel
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          {...getRootProps()}
          className={cn(
            'flex min-h-100 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed bg-muted/20 p-6 text-center transition-colors',
            isDragActive && 'border-primary bg-primary/5',
            isPending && 'cursor-not-allowed opacity-70',
          )}
        >
          <input {...getInputProps()} />
          <Upload className="mb-3 h-8 w-8 text-muted-foreground" />
          <div className="text-sm font-medium">
            {isProcessing
              ? `Processing import file... ${progress}%`
              : isPending
                ? 'Uploading...'
                : isDragActive
                  ? 'Drop the Excel file here'
                  : 'Drag Excel here or click to choose'}
          </div>
          <Button type="button" className="mt-4" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            {isProcessing ? 'Processing...' : isPending ? 'Uploading...' : 'Choose file'}
            {isProcessing ? ` ${progress}%` : ''}
          </Button>
          <div className="mt-2 text-xs text-muted-foreground">Supports .xlsx and .xls files</div>
          {acceptedFiles[0] && (
            <Badge variant="secondary" className="mt-3">
              {acceptedFiles[0].name}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
