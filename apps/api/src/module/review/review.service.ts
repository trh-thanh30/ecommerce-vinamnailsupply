import { Injectable } from '@nestjs/common';
import { order_status, Prisma } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

type ReviewDbClient = Prisma.TransactionClient | PrismaService;

@Injectable()
export class ReviewService {
  constructor(private readonly prisma: PrismaService) {}

  async canReview(customerId: string, orderItemId: string) {
    const orderItem = await this.getReviewableOrderItem(
      customerId,
      orderItemId,
    );

    if (orderItem.review) {
      return { canReview: false, reason: 'ALREADY_REVIEWED' };
    }

    return { canReview: true };
  }

  async create(customerId: string, dto: CreateReviewDto) {
    const orderItem = await this.getReviewableOrderItem(
      customerId,
      dto.order_item_id,
    );
    const eligibility = this.getEligibilityResult(orderItem);

    if (!eligibility.canReview) {
      throw new BadRequestError(`Cannot review: ${eligibility.reason}`);
    }

    if (!orderItem.product_id) {
      throw new BadRequestError('Only product order items can be reviewed');
    }

    if (orderItem.product_id !== dto.product_id) {
      throw new BadRequestError('Review product does not match the order item');
    }

    const imageIds = this.normalizeImageIds(dto.images);

    return await this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          customer_id: customerId,
          product_id: dto.product_id,
          order_item_id: dto.order_item_id,
          rating: dto.rating,
          title: dto.title,
          content: dto.content,
          images: imageIds,
          is_verified: true,
          is_approved: true,
          review_images: {
            create: imageIds.map((assetId) => ({
              asset_id: assetId,
            })),
          },
        },
      });

      await this.syncProductReviewStats(tx, dto.product_id);

      return review;
    });
  }

  async update(customerId: string, reviewId: string, dto: UpdateReviewDto) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.customer_id !== customerId) {
      throw new ForbiddenError('Not your review');
    }

    const imageIds =
      dto.images !== undefined ? this.normalizeImageIds(dto.images) : undefined;

    return await this.prisma.$transaction(async (tx) => {
      const updatedReview = await tx.review.update({
        where: { id: reviewId },
        data: {
          rating: dto.rating,
          title: dto.title,
          content: dto.content,
          ...(imageIds !== undefined && {
            images: imageIds,
            review_images: {
              deleteMany: {},
              create: imageIds.map((assetId) => ({ asset_id: assetId })),
            },
          }),
        },
      });

      if (
        review.is_approved &&
        dto.rating !== undefined &&
        dto.rating !== review.rating
      ) {
        await this.syncProductReviewStats(tx, review.product_id);
      }

      return updatedReview;
    });
  }

  async approve(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    if (review.is_approved) {
      throw new BadRequestError('Review already approved');
    }

    return await this.prisma.$transaction(async (tx) => {
      const updatedReview = await tx.review.update({
        where: { id: reviewId },
        data: { is_approved: true },
      });

      await this.syncProductReviewStats(tx, review.product_id);

      return updatedReview;
    });
  }

  async findByProduct(productId: string, page = 1, limit = 10) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, limit);
    const skip = (safePage - 1) * safeLimit;

    const [total, items] = await Promise.all([
      this.prisma.review.count({
        where: { product_id: productId },
      }),
      this.prisma.review.findMany({
        where: { product_id: productId },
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
        take: safeLimit,
      }),
    ]);

    return {
      items,
      meta: {
        total,
        page: safePage,
        last_page: Math.ceil(total / safeLimit),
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

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    return product;
  }

  async remove(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundError('Review not found');
    }

    return await this.prisma.$transaction(async (tx) => {
      const deletedReview = await tx.review.delete({
        where: { id: reviewId },
      });

      if (review.is_approved) {
        await this.syncProductReviewStats(tx, review.product_id);
      }

      return deletedReview;
    });
  }

  private async getReviewableOrderItem(
    customerId: string,
    orderItemId: string,
  ) {
    const orderItem = await this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        order: {
          select: {
            customer_id: true,
            status: true,
          },
        },
        review: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!orderItem) {
      throw new NotFoundError('Order item not found');
    }

    if (orderItem.order.customer_id !== customerId) {
      throw new ForbiddenError('This order item does not belong to you');
    }

    return orderItem;
  }

  private getEligibilityResult(orderItem: {
    review: { id: string } | null;
    order: { status: order_status };
  }) {
    if (orderItem.review) {
      return { canReview: false, reason: 'ALREADY_REVIEWED' } as const;
    }

    return { canReview: true } as const;
  }

  private normalizeImageIds(images?: string[]) {
    if (!images?.length) {
      return [];
    }

    return [...new Set(images.map((image) => image.trim()).filter(Boolean))];
  }

  private async syncProductReviewStats(db: ReviewDbClient, productId: string) {
    const product = await db.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const [reviewAggregate, reviewBreakdown] = await Promise.all([
      db.review.aggregate({
        where: {
          product_id: productId,
          is_approved: true,
        },
        _avg: {
          rating: true,
        },
        _count: {
          id: true,
        },
      }),
      db.review.groupBy({
        by: ['rating'],
        where: {
          product_id: productId,
          is_approved: true,
        },
        _count: {
          rating: true,
        },
      }),
    ]);

    const ratingCountMap = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    for (const item of reviewBreakdown) {
      switch (item.rating) {
        case 1:
          ratingCountMap[1] = item._count.rating;
          break;
        case 2:
          ratingCountMap[2] = item._count.rating;
          break;
        case 3:
          ratingCountMap[3] = item._count.rating;
          break;
        case 4:
          ratingCountMap[4] = item._count.rating;
          break;
        case 5:
          ratingCountMap[5] = item._count.rating;
          break;
        default:
          break;
      }
    }

    await db.product.update({
      where: { id: productId },
      data: {
        avg_rating: reviewAggregate._avg.rating ?? 0,
        review_count: reviewAggregate._count.id,
        rating_1_count: ratingCountMap[1],
        rating_2_count: ratingCountMap[2],
        rating_3_count: ratingCountMap[3],
        rating_4_count: ratingCountMap[4],
        rating_5_count: ratingCountMap[5],
      },
    });
  }
}
