'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { Button } from '@repo/ui/button';
import { useUploadAsset } from '../hooks/use-assets';
import { Loader2, Upload, X, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';

interface ThumbnailUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ThumbnailUploadDialog({ open, onOpenChange }: ThumbnailUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const uploadMutation = useUploadAsset();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreview(null);
  };

  const handleUpload = async () => {
    if (!file) return;

    uploadMutation.mutate(
      {
        file,
        params: { type: 'THUMBNAIL', folder: 'thumbnails' },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
          clearFile();
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] p-8">
        <DialogHeader>
          <DialogTitle>Upload Thumbnail</DialogTitle>
          <DialogDescription>
            Choose an image to upload as a system thumbnail asset.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center gap-6 py-4">
          {!preview ? (
            <label className="flex flex-col items-center justify-center w-full h-[450px] border-2 border-dashed rounded-xl cursor-pointer bg-surface-subtle hover:bg-muted/10 border-muted-foreground/20 hover:border-primary/50 transition-all duration-300">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <div className="p-4 bg-muted rounded-full mb-4">
                  <Upload className="size-8 text-foreground" />
                </div>
                <p className="mb-2 text-sm text-foreground font-semibold">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-muted-foreground">PNG, JPG or WebP (MAX. 5MB)</p>
              </div>
              <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
            </label>
          ) : (
            <div className="relative w-full h-[450px] rounded-xl overflow-hidden border bg-surface-subtle">
              <Image src={preview} alt="Preview" fill className="object-contain" unoptimized />
              <Button
                size="icon"
                variant="destructive"
                className="absolute top-2 right-2 rounded-full h-8 w-8"
                onClick={clearFile}
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {file && (
            <div className="w-full flex items-center gap-3 p-3 bg-surface-subtle rounded-lg border">
              <div className="p-2 bg-background rounded border">
                <ImageIcon className="size-4 text-muted-foreground" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-xs font-medium truncate">{file.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={uploadMutation.isPending}
          >
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!file || uploadMutation.isPending}>
            {uploadMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              'Upload Thumbnail'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
