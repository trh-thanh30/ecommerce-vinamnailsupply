'use client';

import { useCreateReview, useUpdateReview } from '@/app/hooks/useReview';
import { toast, type Review } from '@repo/shared';
import { Camera, Loader2, Send, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import StarRating from '../ui/StarRating';

const REVIEW_TITLE_MIN_LENGTH = 3;
const REVIEW_TITLE_MAX_LENGTH = 120;
const REVIEW_CONTENT_MIN_LENGTH = 10;
const REVIEW_CONTENT_MAX_LENGTH = 1000;

interface ReviewFormProps {
  productId: string;
  orderItemId: string;
  existingReview?: Review;
  onCancel?: () => void;
}

export default function ReviewForm({
  productId,
  orderItemId,
  existingReview,
  onCancel,
}: ReviewFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [existingImages, setExistingImages] = useState<{ id: string; url: string }[]>([]);
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const createReviewMutation = useCreateReview();
  const updateReviewMutation = useUpdateReview();
  const isEditing = Boolean(existingReview);

  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview));
    };
  }, [previews]);

  useEffect(() => {
    setRating(existingReview?.rating ?? 0);
    setTitle(existingReview?.title ?? '');
    setComment(existingReview?.content ?? '');
    setExistingImages(
      existingReview?.review_images?.map((image) => ({
        id: image.asset_id,
        url: image.asset.url || image.asset.path,
      })) ?? [],
    );
    previews.forEach((preview) => URL.revokeObjectURL(preview));
    setImages([]);
    setPreviews([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingReview?.id]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      if (existingImages.length + images.length + files.length > 5) {
        toast.error('You can only upload up to 5 images');
        return;
      }
      setImages((prev) => [...prev, ...files]);

      const newPreviews = files.map((file) => URL.createObjectURL(file));
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    URL.revokeObjectURL(previews[index] || '');
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingImage = (id: string) => {
    setExistingImages((prev) => prev.filter((image) => image.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedComment = comment.trim();

    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    if (trimmedTitle.length < REVIEW_TITLE_MIN_LENGTH) {
      toast.error(`Review title must be at least ${REVIEW_TITLE_MIN_LENGTH} characters`);
      return;
    }
    if (trimmedComment.length < REVIEW_CONTENT_MIN_LENGTH) {
      toast.error(`Review message must be at least ${REVIEW_CONTENT_MIN_LENGTH} characters`);
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(
      isEditing ? 'Updating your review...' : 'Submitting your review...',
    );

    try {
      if (existingReview) {
        await updateReviewMutation.mutateAsync({
          id: existingReview.id,
          productId,
          data: {
            order_item_id: orderItemId,
            rating,
            title: trimmedTitle,
            content: trimmedComment,
            images: existingImages.map((image) => image.id),
            imageFiles: images,
          },
        });
      } else {
        await createReviewMutation.mutateAsync({
          product_id: productId,
          order_item_id: orderItemId,
          rating,
          title: trimmedTitle,
          content: trimmedComment,
          imageFiles: images,
        });
      }

      toast.success(isEditing ? 'Review updated successfully!' : 'Review submitted successfully!', {
        id: toastId,
      });
      setRating(0);
      setTitle('');
      setComment('');
      previews.forEach((preview) => URL.revokeObjectURL(preview));
      setExistingImages([]);
      setImages([]);
      setPreviews([]);
      onCancel?.();
    } catch (error: unknown) {
      console.error('Submit review error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit review';
      toast.error(errorMessage, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex min-h-full flex-col gap-6 bg-white px-4 py-6 transition-all sm:px-6 md:gap-8 md:px-10 md:py-10"
    >
      <div className="flex flex-col gap-2 border-b border-zinc-100 pb-6">
        <h3 className="text-xl md:text-2xl font-bold uppercase tracking-tight text-primary-400 text-center">
          {isEditing ? 'Edit Your Review' : 'Write a Review'}
        </h3>
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest text-center">
          {isEditing
            ? 'Update your experience for this product'
            : 'Share your experience with our community'}
        </p>
      </div>

      <div className="mx-auto w-full max-w-2xl space-y-8">
        {/* Rating Section */}
        <div className="flex flex-col items-center gap-3">
          <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
            Select Rating
          </label>
          <StarRating rating={rating} max={5} size={28} interactive onChange={setRating} />
        </div>

        <div className="grid grid-cols-1 gap-8">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
              Review Title
            </label>
            <input
              type="text"
              required
              minLength={REVIEW_TITLE_MIN_LENGTH}
              maxLength={REVIEW_TITLE_MAX_LENGTH}
              value={title}
              disabled={isSubmitting}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your review a title"
              className="w-full px-4 py-4 border-b-2 border-zinc-100 focus:border-primary-400 outline-none transition-all text-sm font-semibold text-zinc-900 bg-transparent"
            />
            <p className="text-right text-[10px] font-medium text-zinc-400">
              {title.length}/{REVIEW_TITLE_MAX_LENGTH}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
              Message
            </label>
            <textarea
              rows={5}
              required
              minLength={REVIEW_CONTENT_MIN_LENGTH}
              maxLength={REVIEW_CONTENT_MAX_LENGTH}
              value={comment}
              disabled={isSubmitting}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Start writing here..."
              className="w-full px-4 py-4 border-b-2 border-zinc-100 focus:border-primary-400 outline-none transition-all text-sm font-medium text-zinc-700 bg-transparent resize-none"
            />
            <p className="text-right text-[10px] font-medium text-zinc-400">
              {comment.length}/{REVIEW_CONTENT_MAX_LENGTH}
            </p>
          </div>
          <div className="space-y-4">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest block">
              Upload Photos
            </label>
            <div className="flex flex-wrap gap-4">
              {existingImages.map((image) => (
                <div
                  key={image.id}
                  className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-100 group"
                >
                  <Image src={image.url} alt="Review image" fill className="object-cover" />
                  {!isSubmitting && (
                    <button
                      type="button"
                      onClick={() => removeExistingImage(image.id)}
                      className="absolute -top-2 -right-2 bg-white text-zinc-400 hover:text-red-500 rounded-full p-1 shadow-md border border-zinc-100 transition-colors cursor-pointer"
                      aria-label="Remove existing review image"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
              {previews.map((preview, index) => (
                <div
                  key={index}
                  className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-100 group"
                >
                  <Image src={preview} alt="Preview" fill className="object-cover" unoptimized />
                  {!isSubmitting && (
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute -top-2 -right-2 bg-white text-zinc-400 hover:text-red-500 rounded-full p-1 shadow-md border border-zinc-100 transition-colors cursor-pointer"
                      aria-label="Remove selected review image"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
              {!isSubmitting && existingImages.length + previews.length < 5 && (
                <label className="w-20 h-20 md:w-24 md:h-24 border-2 border-dashed border-zinc-200 hover:border-primary-400 hover:bg-primary-50/10 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all rounded-none group">
                  <Camera
                    size={20}
                    className="text-zinc-400 group-hover:text-primary-400 transition-colors"
                  />
                  <span className="text-[10px] font-bold text-zinc-400 group-hover:text-primary-400 uppercase tracking-widest">
                    Add Photo
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <p className="text-[10px] text-zinc-400 font-medium">
              Optional: Share photos of the product and results. (Max 5 photos)
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col items-stretch justify-center gap-4 border-t border-zinc-100 pt-6 sm:items-center md:flex-row md:gap-8 md:pt-8">
        {onCancel && (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="h-10 text-xs font-semibold uppercase tracking-widest text-zinc-400 transition-colors hover:text-primary-500 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-none bg-primary-400 px-6 text-xs font-semibold uppercase tracking-widest text-white shadow-lg shadow-primary-400/20 transition-all hover:bg-primary-500 active:scale-[0.95] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed sm:w-auto sm:px-12"
        >
          {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          {isSubmitting
            ? isEditing
              ? 'Updating...'
              : 'Submitting...'
            : isEditing
              ? 'Update Review'
              : 'Submit Review'}
        </button>
      </div>
    </form>
  );
}
