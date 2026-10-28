import { splitLines } from '@/app/utils/helper';
import { TextareaField } from '@/app/views/products/components/ProductImportFields';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Label } from '@repo/ui/label';
import { Loader2, Trash2, Upload } from 'lucide-react';
import Image from 'next/image';
import type { ChangeEvent, RefObject } from 'react';

export function MediaSection({
  imagesText,
  isUploading,
  mediaFileInputRef,
  onImagesTextChange,
  onImageUpload,
  onRemoveImage,
}: {
  imagesText: string;
  isUploading: boolean;
  mediaFileInputRef: RefObject<HTMLInputElement | null>;
  onImagesTextChange: (value: string) => void;
  onImageUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
}) {
  const imageUrls = splitLines(imagesText);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Media</CardTitle>
        <CardDescription>
          Use one image URL per line. The first image is the thumbnail.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Label>Images</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            disabled={isUploading}
            onClick={() => mediaFileInputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            Upload images
          </Button>
          <input
            ref={mediaFileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onImageUpload}
          />
        </div>
        <TextareaField
          label="Image URLs"
          value={imagesText}
          rows={6}
          placeholder="https://example.com/product.jpg"
          onChange={onImagesTextChange}
        />
        {imageUrls.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {imageUrls.slice(0, 8).map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="group relative aspect-square overflow-hidden rounded-lg border bg-surface-subtle"
              >
                <Image
                  src={url}
                  alt={`Import product ${index + 1}`}
                  fill
                  className="object-contain"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  className="absolute right-1 top-1 h-7 w-7 opacity-100 shadow-sm sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100"
                  title="Remove image"
                  onClick={() => onRemoveImage(index)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
