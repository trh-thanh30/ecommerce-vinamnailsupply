import { Injectable } from '@nestjs/common';
import { User, asset_type, order_status, Prisma } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsService } from '../assets/assets.service';
import { AssetAccessTypeDto } from '../assets/dto/upload-asset.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

type ReviewDbClient = Prisma.TransactionClient | PrismaService;
type ReviewSortField = 'created_at' | 'rating';

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly assetsService: AssetsService,
  ) {}

  async canReview(customerId: string, orderItemId: string) {
    const orderItem = await this.getReviewableOrderItem(
      customerId,
      orderItemId,
    );

    if (orderItem.order.status !== order_status.DELIVERED) {
      return { canReview: false, reason: 'ORDER_NOT_DELIVERED' } as const;
    }

    return this.getEligibilityResult(orderItem);
  }

  async create(
    customerId: string,
    user: User,
    dto: CreateReviewDto,
    files?: {
      images?: Express.Multer.File[];
    },
  ) {
    const orderItem = await this.getReviewableOrderItem(
      customerId,
      dto.order_item_id,
    );

    if (orderItem.order.status !== order_status.DELIVERED) {
      throw new BadRequestError('Cannot review: ORDER_NOT_DELIVERED');
    }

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

    const assets = await this.resolveReviewAssets(
      user,
      dto.product_id,
      dto.images,
      files?.images,
    );
    const imageIds = assets.map((asset) => asset.id);
    const imageUrls = assets.map((asset) => asset.url);

    return await this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          customer_id: customerId,
          product_id: dto.product_id,
          order_item_id: dto.order_item_id,
          rating: dto.rating,
          title: dto.title,
          content: dto.content,
          images: imageUrls,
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

    const imageAssetIds =
      dto.images !== undefined
        ? await this.normalizeExistingAssetIds(dto.images)
        : undefined;
    const imageUrls =
      imageAssetIds !== undefined
        ? await this.getAssetUrlsByIds(imageAssetIds)
        : undefined;

    return await this.prisma.$transaction(async (tx) => {
      const updatedReview = await tx.review.update({
        where: { id: reviewId },
        data: {
          rating: dto.rating,
          title: dto.title,
          content: dto.content,
          ...(imageAssetIds !== undefined && {
            images: imageUrls,
            review_images: {
              deleteMany: {},
              create: imageAssetIds.map((assetId) => ({ asset_id: assetId })),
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

  async findByProduct(
    productId: string,
    page = 1,
    limit = 10,
    filters?: {
      rating?: number;
      sort_by?: ReviewSortField;
      sort?: 'asc' | 'desc';
    },
  ) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.max(1, limit);
    const skip = (safePage - 1) * safeLimit;
    const where: Prisma.ReviewWhereInput = {
      product_id: productId,
      is_approved: true,
      ...(filters?.rating ? { rating: filters.rating } : {}),
    };
    const orderBy: Prisma.ReviewOrderByWithRelationInput = {
      [filters?.sort_by ?? 'created_at']: filters?.sort ?? 'desc',
    };

    const [total, items] = await Promise.all([
      this.prisma.review.count({
        where,
      }),
      this.prisma.review.findMany({
        where,
        include: {
          customer: {
            select: { username: true },
          },
          review_images: {
            include: { asset: { select: { path: true } } },
          },
        },
        orderBy,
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
    if (orderItem.order.status !== order_status.DELIVERED) {
      return { canReview: false, reason: 'ORDER_NOT_DELIVERED' } as const;
    }

    if (orderItem.review) {
      return { canReview: false, reason: 'ALREADY_REVIEWED' } as const;
    }

    return { canReview: true } as const;
  }

  private async resolveReviewAssets(
    user: User,
    productId: string,
    images?: string[],
    files?: Express.Multer.File[],
  ) {
    const existingAssetIds = await this.normalizeExistingAssetIds(images);
    const existingAssets = existingAssetIds.length
      ? await this.getAssetsByIds(existingAssetIds)
      : [];
    const uploadedAssets = files?.length
      ? await Promise.all(
          files.map((file) =>
            this.assetsService.uploadFile(user, file, {
              folder: 'reviews',
              entityId: productId,
              entityType: 'review',
              accessType: AssetAccessTypeDto.PUBLIC,
              type: asset_type.IMAGE,
            }),
          ),
        )
      : [];

    const mergedAssets = [...existingAssets, ...uploadedAssets];
    const deduped = new Map(mergedAssets.map((asset) => [asset.id, asset]));

    return [...deduped.values()];
  }

  private async normalizeExistingAssetIds(images?: string[]) {
    if (!images?.length) {
      return [];
    }

    const normalized = [
      ...new Set(images.map((image) => image.trim()).filter(Boolean)),
    ];
    if (!normalized.length) {
      return [];
    }

    const assets = await this.getAssetsByIds(normalized);
    return assets.map((asset) => asset.id);
  }

  private async getAssetsByIds(assetIds: string[]) {
    const assets = await Promise.all(
      assetIds.map((assetId) => this.assetsService.getAsset(assetId)),
    );

    return assets.filter((asset) => asset.type === asset_type.IMAGE);
  }

  private async getAssetUrlsByIds(assetIds: string[]) {
    const assets = await this.getAssetsByIds(assetIds);
    return assets.map((asset) => asset.url);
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
