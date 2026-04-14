'use client';

import { useState, useMemo } from 'react';
import ReviewItem from './ReviewItem';
import ReviewForm from './ReviewForm';
import StarRating from '../ui/StarRating';
import { X, Plus, Star } from 'lucide-react';
import SortSelect from '@/app/components/ui/SortSelect';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import { ReviewImage, OrderItem } from '@repo/shared';

import { useReviews, useReviewStats } from '@/app/hooks/useReview';
import { useAuth } from '@/app/hooks/useAuth';
import { useOrders } from '@/app/hooks/useOrders';

const REVIEW_SORT_OPTIONS = [
  { value: 'most-recent', label: 'Most Recent' },
  { value: 'highest-rating', label: 'Highest Rating' },
  { value: 'lowest-rating', label: 'Lowest Rating' },
];

export default function ReviewList({ productId }: { productId: string }) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('most-recent');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { data: stats } = useReviewStats(productId);
  const { data: reviewsData, isLoading: isReviewsLoading } = useReviews(productId, {
    page: currentPage,
    limit: itemsPerPage,
  });

  // Check if current user can review this product
  const { data: ordersResponse } = useOrders({ status: 'DELIVERED' });
  const reviewableItem = useMemo(() => {
    if (!user || !ordersResponse?.data) return null;

    // Find any delivered order item for this product
    for (const order of ordersResponse.data) {
      const item = order.items?.find((i: OrderItem) => i.product_id === productId);
      if (item) return item;
    }
    return null;
  }, [user, ordersResponse, productId]);

  const reviews = reviewsData?.items || [];
  const totalReviews = reviewsData?.meta?.total || 0;
  const totalPages = reviewsData?.meta?.last_page || 1;

  // Star breakdown from real stats
  const ratingDistribution = useMemo(() => {
    if (!stats) return [5, 4, 3, 2, 1].map((s) => ({ star: s, count: 0, percentage: 0 }));

    return [5, 4, 3, 2, 1].map((star) => {
      const count = (stats as Record<string, number | undefined>)[`rating_${star}_count`] || 0;
      return {
        star,
        count,
        percentage: stats.review_count > 0 ? (count / stats.review_count) * 100 : 0,
      };
    });
  }, [stats]);

  const avgRating = stats?.avg_rating || 0;

  const handleSetFilter = (star: number) => {
    setRatingFilter(ratingFilter === star ? null : star);
    setCurrentPage(1);
  };

  return (
    <div id="product-reviews" className="py-16 border-t border-zinc-100 text-left">
      <div className="space-y-10">
        {/* Title - Flush Left */}
        <h2 className="text-[16px] md:text-[18px] font-semibold uppercase tracking-[0.2em] text-primary-500 mb-8">
          Customer Reviews
        </h2>

        {/* Horizontal Summary Bar (PERFECTLY ALIGNED) */}
        <div className="flex flex-col md:flex-row items-stretch justify-between gap-0 mb-8 py-0 border-y border-zinc-100 overflow-hidden">
          {/* Section 1: Average Rating (CENTERED ON MOBILE) */}
          <div className="flex-1 flex flex-col items-center md:items-start justify-center gap-2 py-8 md:border-r border-zinc-100 px-0 md:pr-6">
            <div className="flex items-center gap-3">
              <StarRating rating={avgRating} size={24} className="text-primary-400" />
              <span className="text-lg font-bold text-zinc-900">
                {avgRating.toFixed(1)}{' '}
                <span className="text-zinc-400 text-sm font-medium">/ 5</span>
              </span>
            </div>
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest text-left">
              Based on {reviews.length} total reviews
            </span>
          </div>

          {/* Section 2: Star Breakdown (CENTERED ON MOBILE) */}
          <div className="flex-1 flex flex-col items-center justify-center py-8 md:border-r border-zinc-100 px-0 md:px-8">
            <div className="w-full max-w-[240px] space-y-1.5">
              {ratingDistribution.map((item) => (
                <button
                  key={item.star}
                  onClick={() => handleSetFilter(item.star)}
                  className="group w-full flex items-center gap-3 hover:bg-zinc-50/80 p-1.5 -m-1.5 transition-all outline-none cursor-pointer"
                >
                  <div className="flex gap-1 w-20 shrink-0">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={`${i < item.star ? 'fill-primary-400 text-primary-400' : 'fill-zinc-200 text-zinc-200'}`}
                      />
                    ))}
                  </div>
                  <div className="flex-1 h-3 bg-zinc-100 rounded-none overflow-hidden">
                    <div
                      className="h-full bg-primary-400 rounded-none transition-all duration-500"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                  <span className="w-10 text-xs font-bold text-primary-500 text-center tabular-nums">
                    {item.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Section 3: Action Button (CENTERED ON MOBILE) */}
          <div className="flex-1 flex flex-col items-center md:items-end justify-center py-8 px-0 md:pl-6">
            <div className="flex flex-col items-center gap-6">
              <p className="text-zinc-500 font-medium text-center max-w-md">
                {totalReviews > 0
                  ? `Based on ${totalReviews} real customer reviews`
                  : 'Be the first to share your thoughts on this product'}
              </p>
              {reviewableItem && (
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="w-full max-w-[200px] h-10 bg-primary-400 text-white text-xs font-bold uppercase tracking-widest hover:bg-primary-500 transition-all active:scale-[0.95] rounded-none flex items-center justify-center gap-2 shadow-md shadow-primary-400/20 cursor-pointer"
                >
                  <Plus size={14} className={cn('transition-transform', showForm && 'rotate-45')} />
                  {showForm ? 'Cancel Review' : 'Write a Review'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Review Form Area */}
        {showForm && reviewableItem && (
          <div className="border-b border-zinc-100 mb-12 animate-in fade-in slide-in-from-top-4 duration-500 bg-zinc-50/30">
            <ReviewForm
              productId={productId}
              orderItemId={reviewableItem.id}
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}

        {/* Filter Status & Sort */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-zinc-100">
          <div className="flex items-center gap-4 text-left">
            <span className="text-xs font-bold text-primary-400 uppercase tracking-widest">
              {REVIEW_SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Most Recent'}
            </span>
            {ratingFilter && (
              <button
                onClick={() => setRatingFilter(null)}
                className="flex items-center gap-1 text-xs font-bold text-zinc-400 uppercase tracking-widest hover:text-primary-500"
              >
                <X size={12} />
                Showing {ratingFilter} Star
              </button>
            )}
          </div>
          <div className="flex items-center gap-4">
            <SortSelect
              value={sortBy}
              onSelect={setSortBy}
              options={REVIEW_SORT_OPTIONS}
              align="right"
            />
          </div>
        </div>

        <div className="flex flex-col min-h-[400px] text-left">
          {isReviewsLoading ? (
            <div className="flex flex-col gap-8">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-zinc-100" />
                    <div className="h-4 w-32 bg-zinc-100" />
                  </div>
                  <div className="h-4 w-full bg-zinc-100 pl-11" />
                  <div className="h-4 w-2/3 bg-zinc-100 pl-11" />
                </div>
              ))}
            </div>
          ) : reviews.length > 0 ? (
            reviews.map((review) => (
              <ReviewItem
                key={review.id}
                id={review.id}
                author={review.customer?.username || 'Customer'}
                rating={review.rating}
                date={review.created_at}
                comment={review.content}
                title={review.title}
                images={review.review_images?.map((img: ReviewImage) => img.asset.path) || []}
                isVerified={review.is_verified}
              />
            ))
          ) : (
            <div className="py-20 text-center space-y-4">
              <p className="text-zinc-400 font-medium">No reviews match your selected rating.</p>
              <button
                onClick={() => setRatingFilter(null)}
                className="text-xs font-semibold text-primary-400 uppercase tracking-widest hover:underline cursor-pointer"
              >
                Show All Reviews
              </button>
            </div>
          )}

          {/* Pagination using Shadcn component */}
          {totalPages > 1 && (
            <div className="pt-12 border-t border-zinc-100">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => {
                        if (currentPage > 1) {
                          setCurrentPage(currentPage - 1);
                          window.scrollTo({
                            top: document.getElementById('product-reviews')?.offsetTop ?? 0,
                            behavior: 'smooth',
                          });
                        }
                      }}
                      className={
                        currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'
                      }
                    />
                  </PaginationItem>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        isActive={currentPage === page}
                        onClick={() => {
                          setCurrentPage(page);
                          window.scrollTo({
                            top: document.getElementById('product-reviews')?.offsetTop ?? 0,
                            behavior: 'smooth',
                          });
                        }}
                        className={
                          currentPage === page
                            ? 'bg-primary-500 border-primary-500 hover:bg-primary-600 text-white'
                            : 'cursor-pointer'
                        }
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => {
                        if (currentPage < totalPages) {
                          setCurrentPage(currentPage + 1);
                          window.scrollTo({
                            top: document.getElementById('product-reviews')?.offsetTop ?? 0,
                            behavior: 'smooth',
                          });
                        }
                      }}
                      className={
                        currentPage === totalPages
                          ? 'pointer-events-none opacity-50'
                          : 'cursor-pointer'
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
