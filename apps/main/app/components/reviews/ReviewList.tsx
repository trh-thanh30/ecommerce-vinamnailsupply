'use client';

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/app/components/ui/Pagination-Shadcn';
import SortSelect from '@/app/components/ui/SortSelect';
import { cn } from '@/lib/utils';
import { OrderItem, ReviewImage, type Product, type Review } from '@repo/shared';
import { useQueries } from '@tanstack/react-query';
import { Plus, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import StarRating from '../ui/StarRating';
import ReviewForm from './ReviewForm';
import ReviewItem from './ReviewItem';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { reviewApi } from '@/app/api/review.api';
import { useOrders } from '@/app/hooks/useOrders';
import { useReviews } from '@/app/hooks/useReview';

const REVIEW_SORT_OPTIONS = [
  { value: 'most-recent', label: 'Most Recent' },
  { value: 'highest-rating', label: 'Highest Rating' },
  { value: 'lowest-rating', label: 'Lowest Rating' },
];

const getReviewImageUrls = (review: Review) => {
  if (review.images?.length) {
    return review.images;
  }

  return review.review_images?.map((img: ReviewImage) => img.asset.url || img.asset.path) || [];
};

export default function ReviewList({ product }: { product: Product }) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setShowAuthModal = useAuthStore((state) => state.setShowAuthModal);
  const [showForm, setShowForm] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('most-recent');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const reviewSortParams = useMemo(() => {
    if (sortBy === 'highest-rating') {
      return { sort_by: 'rating' as const, sort: 'desc' as const };
    }

    if (sortBy === 'lowest-rating') {
      return { sort_by: 'rating' as const, sort: 'asc' as const };
    }

    return { sort_by: 'created_at' as const, sort: 'desc' as const };
  }, [sortBy]);
  const { data: reviewsResponse } = useReviews(product.id, {
    page: 1,
    limit: 100,
    ...reviewSortParams,
  });

  const { data: ordersResponse, isLoading: isOrdersLoading } = useOrders(
    { status: 'DELIVERED', limit: 100 },
    { enabled: isAuthenticated },
  );
  const latestProductOrderItem = useMemo(() => {
    if (!user || !ordersResponse?.data) return null;

    const deliveredProductItems = ordersResponse.data.flatMap((order) =>
      (order.items || [])
        .filter((item: OrderItem) => item.product_id === product.id)
        .map((item: OrderItem) => ({ item, orderDate: new Date(order.created_at).getTime() })),
    );

    deliveredProductItems.sort((a, b) => b.orderDate - a.orderDate);

    return deliveredProductItems[0]?.item ?? null;
  }, [user, ordersResponse, product.id]);
  const canReviewQueries = useQueries({
    queries: latestProductOrderItem
      ? [
          {
            queryKey: ['can-review', latestProductOrderItem.id],
            queryFn: () => reviewApi.checkCanReview(latestProductOrderItem.id),
            enabled: isAuthenticated,
            staleTime: 60_000,
          },
        ]
      : [],
  });
  const reviewableItem = useMemo(() => {
    const eligibleIndex = canReviewQueries.findIndex((query) => query.data?.canReview);
    return eligibleIndex >= 0 ? latestProductOrderItem : null;
  }, [canReviewQueries, latestProductOrderItem]);
  const reviewEligibility = useMemo(() => {
    const eligibleIndex = canReviewQueries.findIndex((query) => query.data?.canReview);
    return eligibleIndex >= 0 ? canReviewQueries[eligibleIndex]?.data : undefined;
  }, [canReviewQueries]);
  const isCheckingReviewEligibility =
    isAuthenticated &&
    (isOrdersLoading ||
      (latestProductOrderItem &&
        canReviewQueries.some((query) => query.isLoading || query.isPending)));

  const filteredReviews = useMemo(() => {
    const baseReviews = [...(reviewsResponse?.items || product.reviews || [])];

    const ratingMatched = ratingFilter
      ? baseReviews.filter((review) => review.rating === ratingFilter)
      : baseReviews;

    return ratingMatched.sort((a, b) => {
      if (sortBy === 'highest-rating') {
        return b.rating - a.rating;
      }

      if (sortBy === 'lowest-rating') {
        return a.rating - b.rating;
      }

      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [product.reviews, ratingFilter, reviewsResponse?.items, sortBy]);

  const totalReviews = product.review_count || filteredReviews.length;
  const totalPages = Math.max(1, Math.ceil(filteredReviews.length / itemsPerPage));
  const reviews = filteredReviews.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  // Star breakdown from real stats
  const ratingDistribution = useMemo(() => {
    const ratingCounts = {
      1: product.rating_1_count,
      2: product.rating_2_count,
      3: product.rating_3_count,
      4: product.rating_4_count,
      5: product.rating_5_count,
    } as const;

    return [5, 4, 3, 2, 1].map((star) => {
      const count = ratingCounts[star as keyof typeof ratingCounts] || 0;
      return {
        star,
        count,
        percentage: product.review_count > 0 ? (count / product.review_count) * 100 : 0,
      };
    });
  }, [product]);

  const avgRating = product.avg_rating || 0;

  const handleSetFilter = (star: number) => {
    setRatingFilter(ratingFilter === star ? null : star);
    setCurrentPage(1);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [sortBy]);

  useEffect(() => {
    if (!reviewableItem) {
      setShowForm(false);
    }
  }, [reviewableItem]);

  return (
    <div id="product-reviews" className="mt-8 py-16 border-t border-t-zinc-100 text-left">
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
              Based on {totalReviews} total reviews
            </span>
          </div>

          {/* Section 2: Star Breakdown (CENTERED ON MOBILE) */}
          <div className="flex-1 flex flex-col items-center justify-center py-8 md:border-r border-zinc-100 px-0 md:px-8">
            <div className="w-full max-w-60 space-y-1.5">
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
              {!isAuthenticated ? (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="w-full max-w-50 h-10 border border-primary-400 text-primary-400 text-xs font-bold uppercase tracking-widest hover:bg-primary-400 hover:text-white transition-all active:scale-[0.95] rounded-none flex items-center justify-center gap-2 cursor-pointer"
                >
                  Sign in to Review
                </button>
              ) : reviewableItem ? (
                <button
                  onClick={() => setShowForm(!showForm)}
                  className="w-full max-w-50 h-10 bg-primary-400 text-white text-xs font-bold uppercase tracking-widest hover:bg-primary-500 transition-all active:scale-[0.95] rounded-none flex items-center justify-center gap-2 shadow-md shadow-primary-400/20 cursor-pointer"
                >
                  <Plus size={14} className={cn('transition-transform', showForm && 'rotate-45')} />
                  {showForm
                    ? 'Cancel Review'
                    : reviewEligibility?.mode === 'edit'
                      ? 'Edit Review'
                      : 'Write a Review'}
                </button>
              ) : (
                <p className="text-center text-xs font-semibold uppercase tracking-widest text-zinc-400">
                  {isCheckingReviewEligibility
                    ? 'Checking your orders...'
                    : 'Buy and receive this item to leave a review'}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Review Form Area */}
        {showForm && reviewableItem && (
          <div className="border-b border-zinc-100 mb-12 animate-in fade-in slide-in-from-top-4 duration-500 bg-zinc-50/30">
            <ReviewForm
              productId={product.id}
              orderItemId={reviewableItem.id}
              existingReview={reviewEligibility?.review}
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
              onSelect={(value) => {
                setSortBy(value);
                setCurrentPage(1);
              }}
              options={REVIEW_SORT_OPTIONS}
              align="right"
            />
          </div>
        </div>

        <div
          className={cn(
            'flex flex-col text-left',
            reviews.length > 0 ? 'min-h-100' : 'min-h-44 border-b border-zinc-100',
          )}
        >
          {reviews.length > 0 ? (
            reviews.map((review: Review) => (
              <ReviewItem
                key={review.id}
                id={review.id}
                author={review.customer?.username || 'Customer'}
                rating={review.rating}
                date={review.created_at}
                updatedAt={review.updated_at}
                comment={review.content}
                title={review.title}
                images={getReviewImageUrls(review)}
                isVerified={review.is_verified}
              />
            ))
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <p className="text-zinc-400 font-medium">
                {totalReviews > 0
                  ? 'No reviews match your selected rating.'
                  : 'No reviews yet for this product.'}
              </p>
              {totalReviews > 0 && ratingFilter && (
                <button
                  onClick={() => setRatingFilter(null)}
                  className="text-xs font-semibold text-primary-400 uppercase tracking-widest hover:underline cursor-pointer"
                >
                  Show All Reviews
                </button>
              )}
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
