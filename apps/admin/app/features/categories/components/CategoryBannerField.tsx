'use client';

import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Label } from '@repo/ui/label';
import { Upload, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';

export function CategoryBannerField({
  value,
  file,
  onFileChange,
  disabled,
}: {
  value: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  disabled?: boolean;
}) {
  const toast = useToast();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setFilePreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const preview = file ? filePreview : value;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Category Banner</Label>
      <p id={`${id}-description`} className="text-xs text-muted-foreground">
        Shown at the top of the category page. Use a wide landscape image.
      </p>
      {preview ? (
        <div className="overflow-hidden rounded-lg border bg-background">
          <div className="relative aspect-[16/5] w-full bg-muted/10">
            <Image
              src={preview}
              alt="Category banner preview"
              fill
              className="object-cover"
              unoptimized
            />
          </div>
          <div className="flex items-center justify-end gap-2 border-t p-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              Change banner
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="icon-sm"
              disabled={disabled}
              aria-label="Remove category banner"
              onClick={() => {
                onFileChange(null);
                toast.error('Banner removed. Save the category to apply.');
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Upload className="h-6 w-6 text-muted-foreground" />
          Choose banner image
        </button>
      )}
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={disabled}
        aria-describedby={`${id}-description`}
        onChange={(event) => {
          const selectedFile = event.target.files?.[0];
          if (selectedFile) {
            onFileChange(selectedFile);
            toast.success('Banner selected. Save the category to apply.');
          }
          event.target.value = '';
        }}
      />
      {file ? <p className="break-all text-xs text-muted-foreground">{file.name}</p> : null}
    </div>
  );
}
