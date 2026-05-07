import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';

export type ReviewDbClient = Prisma.TransactionClient | PrismaService;
export type ReviewSortField = 'created_at' | 'rating';

@Injectable()
export class ReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return this.prisma.$transaction(fn);
  }

  findById(id: string, client: ReviewDbClient = this.prisma) {
    return client.review.findUnique({ where: { id } });
  }

  create(data: Prisma.ReviewCreateInput, client: ReviewDbClient = this.prisma) {
    return client.review.create({ data });
  }

  update(
    id: string,
    data: Prisma.ReviewUpdateInput,
    client: ReviewDbClient = this.prisma,
  ) {
    return client.review.update({ where: { id }, data });
  }

  delete(id: string, client: ReviewDbClient = this.prisma) {
    return client.review.delete({ where: { id } });
  }

  findReviewableOrderItem(customerId: string, orderItemId: string) {
    return this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        order: {
          select: {
            customer_id: true,
            status: true,
            created_at: true,
          },
        },
        review: {
          select: {
            id: true,
          },
        },
      },
    });
  }

  findOrderItemOrderDate(orderItemId: string) {
    return this.prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: {
        order: {
          select: {
            created_at: true,
          },
        },
      },
    });
  }

  findCustomerProductReview(customerId: string, productId: string) {
    return this.prisma.review.findFirst({
      where: {
        customer_id: customerId,
        product_id: productId,
      },
      include: {
        order_item: {
          include: {
            order: {
              select: {
                created_at: true,
              },
            },
          },
        },
        review_images: {
          include: {
            asset: true,
          },
        },
      },
      orderBy: {
        updated_at: 'desc',
      },
    });
  }

  listApprovedByProduct(params: {
    productId: string;
    skip: number;
    take: number;
    filters?: {
      rating?: number;
      sort_by?: ReviewSortField;
      sort?: 'asc' | 'desc';
    };
  }) {
    const { productId, skip, take, filters } = params;
    const where: Prisma.ReviewWhereInput = {
      product_id: productId,
      is_approved: true,
      ...(filters?.rating ? { rating: filters.rating } : {}),
    };
    const orderBy: Prisma.ReviewOrderByWithRelationInput = {
      [filters?.sort_by ?? 'created_at']: filters?.sort ?? 'desc',
    };

    return Promise.all([
      this.prisma.review.count({ where }),
      this.prisma.review.findMany({
        where,
        include: {
          customer: {
            select: { username: true },
          },
          review_images: {
            include: { asset: true },
          },
        },
        orderBy,
        skip,
        take,
      }),
    ]);
  }

  findProductReviewStats(productId: string) {
    return this.prisma.product.findUnique({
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
  }

  findProductById(productId: string, client: ReviewDbClient = this.prisma) {
    return client.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });
  }

  aggregateApprovedReviews(productId: string, client: ReviewDbClient) {
    return client.review.aggregate({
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
    });
  }

  groupApprovedReviewsByRating(productId: string, client: ReviewDbClient) {
    return client.review.groupBy({
      by: ['rating'],
      where: {
        product_id: productId,
        is_approved: true,
      },
      _count: {
        rating: true,
      },
    });
  }

  updateProductReviewStats(
    productId: string,
    data: Prisma.ProductUpdateInput,
    client: ReviewDbClient,
  ) {
    return client.product.update({
      where: { id: productId },
      data,
    });
  }
}
