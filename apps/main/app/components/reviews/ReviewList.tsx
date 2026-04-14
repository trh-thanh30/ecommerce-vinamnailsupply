'use client';

import { useState, useMemo, useEffect } from 'react';
import ReviewItem, { ReviewItemProps } from './ReviewItem';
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

const MOCK_REVIEWS: ReviewItemProps[] = [
  {
    id: '1',
    author: 'Sarah Johnson',
    title: 'Absolutely stunning results!',
    rating: 5,
    date: '2026-03-15',
    comment:
      'I have been using this for a month now and I can not believe the difference it makes. The quality is top-notch and the results are better than advertised. The application is effortless and it lasts for a really long time without chipping.',
    isVerified: true,
    images: [
      'https://images.unsplash.com/photo-1604654894611-6973b376cbde?auto=format&fit=crop&q=80&w=400',
      'https://images.unsplash.com/photo-1627384113743-6bd5a479fffd?auto=format&fit=crop&q=80&w=400',
    ],
  },
  {
    id: '2',
    author: 'Michael Chen',
    title: 'Smooth application and great color',
    rating: 4,
    date: '2026-03-10',
    comment:
      'Great product overall. The application process is smooth and the color is exactly as shown on the website. I deducted one star only because the drying time was slightly longer than expected, but the finish is beautiful.',
    isVerified: true,
    images: [
      'https://images.unsplash.com/photo-1632345031435-072706a238b7?auto=format&fit=crop&q=80&w=400',
    ],
  },
  {
    id: '3',
    author: 'Emma Davis',
    title: 'Worth every penny',
    rating: 5,
    date: '2026-02-28',
    comment:
      'I have tried many competitors but this one stands out for its durability and professional look. Worth every penny! It gives that perfect salon-quality finish right at home. Highly recommended for anyone starting out.',
    isVerified: true,
  },
  {
    id: '4',
    author: 'David Wilson',
    title: 'Excellent packaging and fast shipping',
    rating: 4,
    date: '2026-02-15',
    comment:
      'Exactly what I was looking for. The packaging was secure and arrived earlier than expected. The product itself is high quality. I will definitely be ordering from this brand again in the future.',
    isVerified: true,
  },
  {
    id: '5',
    author: 'Sophie Taylor',
    title: 'Perfect for professional use',
    rating: 5,
    date: '2026-01-20',
    comment:
      'I use this in my professional salon and my clients love it. It holds up exceptionally well under heavy use and the shine is incredible. It has become a staple in my professional kit.',
    isVerified: true,
    images: [
      'https://images.unsplash.com/photo-1607591792258-457a7bd3eaa9?auto=format&fit=crop&q=80&w=400',
    ],
  },
  {
    id: '6',
    author: 'James Miller',
    title: 'Good but takes time to dry',
    rating: 3,
    date: '2026-01-05',
    comment:
      'It is okay, but I expected a bit more for the price. The finish is good but takes longer to dry than other brands I have used. If you have patience, the result is nice, but not for quick touch-ups.',
    isVerified: false,
  },
  {
    id: '7',
    author: 'Olivia Brown',
    title: 'Never disappoints',
    rating: 5,
    date: '2025-12-15',
    comment:
      'I could not be happier with this purchase. It is my third time buying and it never disappoints. The consistency is always perfect and the color selection is vast. A must-have for any beauty enthusiast.',
    isVerified: true,
  },
  {
    id: '8',
    author: 'Daniel Garcia',
    title: 'Dependable and consistent',
    rating: 4,
    date: '2025-11-30',
    comment:
      'Reliable and consistent. Would recommend to anyone looking for a dependable option. Solid performance across the board. The bottle design is also very ergonomic and easy to handle.',
    isVerified: true,
  },
  {
    id: '9',
    author: 'Isabella Martinez',
    title: 'Beautiful texture',
    rating: 5,
    date: '2025-11-20',
    comment:
      'The texture of this product is simply amazing. It glides on so smoothly and levels perfectly. I was skeptical at first, but now I am a total convert. Can not wait to try more colors!',
    isVerified: true,
    images: [
      'https://images.unsplash.com/photo-1610992015732-2449b0c26670?auto=format&fit=crop&q=80&w=400',
    ],
  },
  {
    id: '10',
    author: 'Lucas Thompson',
    title: 'Great value for money',
    rating: 5,
    date: '2025-11-10',
    comment:
      'You get so much value for what you pay. The professional quality at this price range is hard to find. I have recommended this to all my friends and they are equally impressed with the results.',
    isVerified: true,
  },
  {
    id: '11',
    author: 'Mia Anderson',
    title: 'A bit sheer but lovely',
    rating: 4,
    date: '2025-10-25',
    comment:
      'The color is a bit more sheer than I expected, needing three coats for full opacity. However, the end result is still very lovely and has a natural look to it. Perfect for everyday wear.',
    isVerified: true,
  },
  {
    id: '12',
    author: 'Ethan White',
    title: 'Staple in my routine',
    rating: 5,
    date: '2025-10-05',
    comment:
      'This has become an absolute staple in my routine. I can the count on it for any occasion. The longevity is particularly impressive, lasting nearly three weeks without any signs of wear.',
    isVerified: true,
  },
];

const REVIEW_SORT_OPTIONS = [
  { value: 'most-recent', label: 'Most Recent' },
  { value: 'highest-rating', label: 'Highest Rating' },
  { value: 'lowest-rating', label: 'Lowest Rating' },
];

export default function ReviewList({ productId }: { productId: string }) {
  const [showForm, setShowForm] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState('most-recent');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const reviews = MOCK_REVIEWS;

  // Use productId to satisfy linting until real API is implemented
  useEffect(() => {
    if (productId) {
      console.log(`Loading reviews for product: ${productId}`);
    }
  }, [productId]);

  const sortedReviews = useMemo(() => {
    const result = [...reviews];
    if (sortBy === 'highest-rating') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'lowest-rating') {
      result.sort((a, b) => a.rating - b.rating);
    } else {
      result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return result;
  }, [reviews, sortBy]);

  const filteredReviews = useMemo(() => {
    return ratingFilter ? sortedReviews.filter((r) => r.rating === ratingFilter) : sortedReviews;
  }, [sortedReviews, ratingFilter]);

  const ratingDistribution = useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => r.rating === star).length;
      return {
        star,
        count,
        percentage: reviews.length > 0 ? (count / reviews.length) * 100 : 0,
      };
    });
  }, [reviews]);

  const totalPages = Math.ceil(filteredReviews.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentReviews = filteredReviews.slice(indexOfFirstItem, indexOfLastItem);

  const avgRating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;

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
            <button
              onClick={() => {
                const nextState = !showForm;
                setShowForm(nextState);
                if (nextState) {
                  setTimeout(() => {
                    const el = document.getElementById('review-form-area');
                    if (el) {
                      const offset = el.getBoundingClientRect().top + window.scrollY - 150;
                      window.scrollTo({ top: offset, behavior: 'smooth' });
                    }
                  }, 100);
                }
              }}
              className="w-full max-w-[200px] h-10 bg-primary-400 text-white text-xs font-bold uppercase tracking-widest hover:bg-primary-500 transition-all active:scale-[0.95] rounded-none flex items-center justify-center gap-2 shadow-md shadow-primary-400/20 cursor-pointer"
            >
              <Plus size={14} />
              {showForm ? 'Cancel Review' : 'Write a Review'}
            </button>
          </div>
        </div>

        {/* Review Form Area with Smooth Slide & Push Transition */}
        <div
          id="review-form-area"
          className={`transition-all duration-700 ease-in-out overflow-hidden ${
            showForm
              ? 'max-h-[1200px] opacity-100 mb-16'
              : 'max-h-0 opacity-0 mb-0 pointer-events-none'
          }`}
        >
          <div className="max-w-3xl mx-auto py-8">
            <ReviewForm onCancel={() => setShowForm(false)} />
          </div>
        </div>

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

        {/* Reviews List */}
        <div className="flex flex-col min-h-[400px] text-left">
          {currentReviews.length > 0 ? (
            currentReviews.map((review) => <ReviewItem key={review.id} {...review} />)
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
                            ? 'bg-primary-500 border-primary-500 hover:bg-primary-600'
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
