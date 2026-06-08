import type { Prisma } from '@prisma/client';
import type { manualOrderInclude } from './repository/manual-order.repository';

export type ManualOrderEntity = Prisma.ManualOrderGetPayload<{
  include: typeof manualOrderInclude;
}>;

export type ManualOrderListItem = Prisma.ManualOrderGetPayload<{
  include: {
    customer: {
      select: {
        id: true;
        username: true;
        email: true;
        phone: true;
        user: { select: { full_name: true } };
      };
    };
    items: true;
  };
}>;

export interface ManualOrderListQuery {
  where: Record<string, unknown>;
  skip: number;
  take: number;
  orderBy: Record<string, 'asc' | 'desc'>[];
}
