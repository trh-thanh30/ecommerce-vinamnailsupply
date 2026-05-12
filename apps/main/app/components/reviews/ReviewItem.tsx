'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { useReportReview } from '@/app/hooks/useReview';
import type { ReviewReportReason } from '@/app/api/review.api';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { CheckCircle2, Clock3, Flag, Loader2, Send, User } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import StarRating from '../ui/StarRating';

export interface ReviewItemProps {
  id: string;
  author: string;
  rating: number;
  date: string;
  editedAt?: string | null;
  comment: string;
  title?: string;
  images?: string[];
  isVerified?: boolean;
  hasPendingReportByMe?: boolean;
  isOwnReview?: boolean;
}

const REPORT_REASONS: { value: ReviewReportReason; label: string }[] = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'OFFENSIVE', label: 'Offensive' },
  { value: 'FAKE', label: 'Fake review' },
  { value: 'IRRELEVANT', label: 'Irrelevant' },
  { value: 'OTHER', label: 'Other' },
];

const isEditedReview = (createdAt: string, editedAt?: string | null) => {
  if (!editedAt) return false;

  const createdTime = new Date(createdAt).getTime();
  const editedTime = new Date(editedAt).getTime();

  if (Number.isNaN(createdTime) || Number.isNaN(editedTime)) {
    return false;
  }

  return editedTime - createdTime > 1000;
};

const formatReviewEditedAt = (editedAt: string) =>
  new Date(editedAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const formatReviewCreatedAt = (createdAt: string) =>
  new Date(createdAt).toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  });

export default function ReviewItem({
  id,
  author,
  rating,
  date,
  editedAt,
  comment,
  title,
  images = [],
  isVerified = false,
  hasPendingReportByMe = false,
  isOwnReview = false,
}: ReviewItemProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setShowAuthModal = useAuthStore((state) => state.setShowAuthModal);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [hasReported, setHasReported] = useState(hasPendingReportByMe);
  const [reason, setReason] = useState<ReviewReportReason>('SPAM');
  const [description, setDescription] = useState('');
  const reportReviewMutation = useReportReview();
  const wasEdited = isEditedReview(date, editedAt);

  useEffect(() => {
    setHasReported(hasPendingReportByMe);
  }, [hasPendingReportByMe]);

  const handleOpenReport = () => {
    if (isOwnReview) {
      return;
    }

    if (hasReported) {
      return;
    }

    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    setIsReportOpen(true);
  };

  const handleSubmitReport = async (event: React.FormEvent) => {
    event.preventDefault();

    const toastId = toast.loading('Submitting report...');

    try {
      await reportReviewMutation.mutateAsync({
        id,
        data: {
          reason,
          description: description.trim() || undefined,
        },
      });

      toast.success('Review report submitted', { id: toastId });
      setHasReported(true);
      setDescription('');
      setReason('SPAM');
      setIsReportOpen(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit report';
      if (errorMessage.toLowerCase().includes('pending report')) {
        setHasReported(true);
        setIsReportOpen(false);
      }
      toast.error(errorMessage, { id: toastId });
    }
  };

  return (
    <div className="py-8 border-b border-zinc-100 last:border-0 flex flex-col gap-4">
      {/* 1. User Profile & Verified Badge (MOVED TO TOP) */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-primary-400">
            <User size={16} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-900">
              {author}
            </span>
            {isVerified && (
              <span className="px-2 py-0.5 bg-primary-400 text-xs font-semibold text-white uppercase tracking-widest rounded-sm">
                Verified
              </span>
            )}
          </div>
        </div>

        {!isOwnReview && (
          <button
            type="button"
            disabled={hasReported}
            onClick={handleOpenReport}
            className="inline-flex h-8 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-400 transition-colors hover:text-primary-500 cursor-pointer disabled:cursor-default disabled:text-zinc-300 disabled:hover:text-zinc-300"
          >
            {hasReported ? <CheckCircle2 size={13} /> : <Flag size={13} />}
            {hasReported ? 'Reported' : 'Report'}
          </button>
        )}
      </div>

      {/* 2. Stars and Date */}
      <div className="pl-11 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <StarRating rating={rating} size={16} className="text-primary-500" />
          <span className="text-xs font-semibold text-zinc-400 tracking-widest">
            {formatReviewCreatedAt(date)}
          </span>
        </div>
        {wasEdited && editedAt && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-500">
            <Clock3 size={12} className="text-primary-400" />
            <span className="uppercase tracking-wider text-zinc-400">Updated</span>
            <span className="text-zinc-600">{formatReviewEditedAt(editedAt)}</span>
          </span>
        )}
      </div>

      {/* 3. Comment Content */}
      <div className="mt-1 pl-11 flex flex-col gap-4">
        {title && (
          <h4 className="text-sm font-semibold text-zinc-900 uppercase tracking-tight">{title}</h4>
        )}
        <p className="text-sm text-zinc-900 leading-relaxed font-base">{comment}</p>

        {images.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-2">
            {images.map((img, index) => (
              <div
                key={index}
                className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-100 overflow-hidden cursor-zoom-in hover:border-primary-400 transition-colors"
              >
                <Image
                  src={img}
                  alt={`Review attachment ${index + 1}`}
                  fill
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-none border-zinc-100 p-0">
          <DialogHeader className="border-b border-zinc-100 px-5 py-5 text-left">
            <DialogTitle className="text-base font-semibold uppercase tracking-tight text-primary-400">
              Report Review
            </DialogTitle>
            <DialogDescription className="text-sm text-zinc-500">
              This report will be sent to our moderation team.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitReport} className="space-y-5 px-5 py-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-widest text-primary-400">
                Reason
              </label>
              <select
                value={reason}
                disabled={reportReviewMutation.isPending}
                onChange={(event) => setReason(event.target.value as ReviewReportReason)}
                className="h-11 w-full border-b-2 border-zinc-100 bg-transparent text-sm font-semibold text-zinc-900 outline-none transition-colors focus:border-primary-400 disabled:opacity-60"
              >
                {REPORT_REASONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-widest text-primary-400">
                Details
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                value={description}
                disabled={reportReviewMutation.isPending}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Add context for the moderation team"
                className="w-full resize-none border-b-2 border-zinc-100 bg-transparent px-0 py-3 text-sm font-medium text-zinc-700 outline-none transition-colors focus:border-primary-400 disabled:opacity-60"
              />
            </div>

            <div className="flex items-center justify-end gap-4 border-t border-zinc-100 pt-5">
              <button
                type="button"
                disabled={reportReviewMutation.isPending}
                onClick={() => setIsReportOpen(false)}
                className="h-10 text-xs font-semibold uppercase tracking-widest text-zinc-400 transition-colors hover:text-primary-500 disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportReviewMutation.isPending}
                className="inline-flex h-10 items-center justify-center gap-2 bg-primary-400 px-5 text-xs font-semibold uppercase tracking-widest text-white transition-colors hover:bg-primary-500 disabled:opacity-70 cursor-pointer"
              >
                {reportReviewMutation.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Submit
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
