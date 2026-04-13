import { Injectable, Logger } from '@nestjs/common';
import { order_status } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewService {
  private readonly logger = new Logger(ReviewService.name);

  constructor(private readonly prisma: PrismaService) {}

  async canReview(customerId: string, orderItemId: string) {
    const orderItem = await this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        order: true,
        review: true,
      },
    });

    if (!orderItem) {
      throw new NotFoundError('Order item not found');
    }

    if (orderItem.order.customer_id !== customerId) {
      throw new ForbiddenError('This order item does not belong to you');
    }

    if (orderItem.review) {
      return { canReview: false, reason: 'ALREADY_REVIEWED' };
    }

    if (orderItem.order.status !== order_status.DELIVERED) {
      return { canReview: false, reason: 'ORDER_NOT_DELIVERED' };
    }

    return { canReview: true };
  }

  async create(customerId: string, dto: CreateReviewDto) {
    const check = await this.canReview(customerId, dto.order_item_id);
    if (!check.canReview) {
      throw new BadRequestError(`Cannot review: ${check.reason}`);
    }

    return await this.prisma.review.create({
      data: {
        customer_id: customerId,
        product_id: dto.product_id,
        order_item_id: dto.order_item_id,
        rating: dto.rating,
        title: dto.title,
        content: dto.content,
        is_verified: true,
        is_approved: false, // Default false for moderation
        review_images: {
          create: dto.images?.map((assetId) => ({
            asset_id: assetId,
          })),
        },
      },
    });
  }

  async update(customerId: string, reviewId: string, dto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) throw new NotFoundError('Review not found');
    if (review.customer_id !== customerId)
      throw new ForbiddenError('Not your review');
    if (review.is_approved) {
      throw new BadRequestError(
        'Cannot edit product review after it has been approved',
      );
    }

    return await this.prisma.review.update({
      where: { id: reviewId },
      data: {
        rating: dto.rating,
        title: dto.title,
        content: dto.content,
        ...(dto.images && {
          review_images: {
            deleteMany: {},
            create: dto.images.map((assetId) => ({ asset_id: assetId })),
          },
        }),
      },
    });
  }

  async approve(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) throw new NotFoundError('Review not found');
    if (review.is_approved)
      throw new BadRequestError('Review already approved');

    return await this.prisma.$transaction(async (tx) => {
      // 1. Approve
      const updatedReview = await tx.review.update({
        where: { id: reviewId },
        data: { is_approved: true },
      });

      // 2. Update Product Stats
      const product = await tx.product.findUnique({
        where: { id: review.product_id },
      });

      if (!product) throw new NotFoundError('Product not found');

      const r = review.rating;
      const newReviewCount = product.review_count + 1;
      const ratingField = `rating_${r}_count` as keyof typeof product;
      const currentRatingCount = (product[ratingField] as number) || 0;

      // New Average = (OldAvg * OldCount + NewRating) / NewCount
      const newAvgRating =
        (product.avg_rating * product.review_count + r) / newReviewCount;

      await tx.product.update({
        where: { id: review.product_id },
        data: {
          avg_rating: newAvgRating,
          review_count: newReviewCount,
          [ratingField]: currentRatingCount + 1,
        },
      });

      return updatedReview;
    });
  }

  async findByProduct(productId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [total, items] = await Promise.all([
      this.prisma.review.count({
        where: { product_id: productId, is_approved: true },
      }),
      this.prisma.review.findMany({
        where: { product_id: productId, is_approved: true },
        include: {
          customer: {
            select: { username: true },
          },
          review_images: {
            include: { asset: { select: { path: true } } },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        last_page: Math.ceil(total / limit),
      },
    };
  }

  async getStats(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: {
        avg_rating: true,
        review_count: true,
        rating_1_count: true,
        rating_2_count: true,
        rating_3_count: true,
        rating_4_count: true,
        rating_5_count: true,
      },
    });

    if (!product) throw new NotFoundError('Product not found');

    return product;
  }

  async remove(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) throw new NotFoundError('Review not found');

    if (!review.is_approved) {
      // Just delete if not approved
      return await this.prisma.review.delete({ where: { id: reviewId } });
    }

    // If approved, we must update product stats in transaction
    return await this.prisma.$transaction(async (tx) => {
      // 1. Delete review
      const deletedReview = await tx.review.delete({
        where: { id: reviewId },
      });

      // 2. Update Product Stats (Reverse)
      const product = await tx.product.findUnique({
        where: { id: review.product_id },
      });

      if (!product) return deletedReview; // Product might have been deleted too

      const r = review.rating;
      const newReviewCount = Math.max(0, product.review_count - 1);
      const ratingField = `rating_${r}_count` as keyof typeof product;
      const currentRatingCount = (product[ratingField] as number) || 0;

      let newAvgRating = 0;
      if (newReviewCount > 0) {
        // New Average = (OldAvg * OldCount - DeletedRating) / NewCount
        newAvgRating =
          (product.avg_rating * product.review_count - r) / newReviewCount;
      }

      await tx.product.update({
        where: { id: review.product_id },
        data: {
          avg_rating: newAvgRating,
          review_count: newReviewCount,
          [ratingField]: Math.max(0, currentRatingCount - 1),
        },
      });

      return deletedReview;
    });
  }
}
