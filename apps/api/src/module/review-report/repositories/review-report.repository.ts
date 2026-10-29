import { Injectable } from '@nestjs/common';
import {
  Prisma,
  review_report_reason,
  review_report_status,
} from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { ReviewReportSortField } from '../dto/list-review-reports.dto';

@Injectable()
export class ReviewReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  findReviewContext(reviewId: string) {
    return this.prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        customer: {
          select: {
            id: true,
            username: true,
            email: true,
            user_id: true,
          },
        },
      },
    });
  }

  create(data: Prisma.ReviewReportUncheckedCreateInput) {
    return this.prisma.reviewReport.create({
      data,
      include: this.detailInclude(),
    });
  }

  findById(id: string) {
    return this.prisma.reviewReport.findUnique({
      where: { id },
      include: this.detailInclude(),
    });
  }

  update(id: string, data: Prisma.ReviewReportUncheckedUpdateInput) {
    return this.prisma.reviewReport.update({
      where: { id },
      data,
      include: this.detailInclude(),
    });
  }

  list(params: {
    skip: number;
    take: number;
    filters?: {
      q?: string;
      status?: review_report_status;
      reason?: review_report_reason;
      review_id?: string;
      product_id?: string;
      reporter_user_id?: string;
      sort_by?: ReviewReportSortField;
      sort?: 'asc' | 'desc';
    };
  }) {
    const { skip, take, filters } = params;
    const q = filters?.q?.trim();
    const where: Prisma.ReviewReportWhereInput = {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.reason ? { reason: filters.reason } : {}),
      ...(filters?.review_id ? { review_id: filters.review_id } : {}),
      ...(filters?.reporter_user_id
        ? { reporter_user_id: filters.reporter_user_id }
        : {}),
      ...(filters?.product_id
        ? { review: { product_id: filters.product_id } }
        : {}),
      ...(q
        ? {
            OR: [
              { description: { contains: q, mode: 'insensitive' } },
              { resolution_note: { contains: q, mode: 'insensitive' } },
              {
                review: {
                  title: { contains: q, mode: 'insensitive' },
                },
              },
              {
                review: {
                  content: { contains: q, mode: 'insensitive' },
                },
              },
              {
                review: {
                  product: {
                    name: { contains: q, mode: 'insensitive' },
                  },
                },
              },
              {
                reporter: {
                  email: { contains: q, mode: 'insensitive' },
                },
              },
              {
                reporter: {
                  username: { contains: q, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };
    const orderBy: Prisma.ReviewReportOrderByWithRelationInput = {
      [filters?.sort_by ?? 'created_at']: filters?.sort ?? 'desc',
    };

    return Promise.all([
      this.prisma.reviewReport.findMany({
        where,
        include: this.listInclude(),
        orderBy,
        skip,
        take,
      }),
      this.prisma.reviewReport.count({ where }),
    ]);
  }

  private listInclude() {
    return {
      reporter: {
        select: {
          id: true,
          email: true,
          username: true,
          full_name: true,
        },
      },
      resolved_by: {
        select: {
          id: true,
          email: true,
          username: true,
          full_name: true,
        },
      },
      review: {
        include: {
          customer: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
      },
    } satisfies Prisma.ReviewReportInclude;
  }

  private detailInclude() {
    return {
      ...this.listInclude(),
      review: {
        include: {
          customer: {
            select: {
              id: true,
              username: true,
              email: true,
            },
          },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              sku: true,
            },
          },
          order_item: {
            select: {
              id: true,
              order_id: true,
              name: true,
              quantity: true,
              order: {
                select: {
                  id: true,
                  order_code: true,
                  status: true,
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
      },
    } satisfies Prisma.ReviewReportInclude;
  }
}
