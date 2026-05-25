import { Prisma } from '@prisma/client';

export const customerUserSelect = {
  id: true,
  email: true,
  username: true,
  phone: true,
  full_name: true,
  avatar_url: true,
  is_verified: true,
} satisfies Prisma.UserSelect;

export type CustomerWithUser = Prisma.CustomerGetPayload<{
  include: { user: true };
}>;

export type CustomerUniqueField = 'email' | 'username' | 'phone';
export type ChangedUniqueField = [CustomerUniqueField, string];

export type CustomerListQuery = {
  where: Record<string, unknown>;
  skip: number;
  take: number;
  orderBy: Record<string, 'asc' | 'desc'> | Record<string, 'asc' | 'desc'>[];
};

export type CustomerOrdersQuery = {
  where: Record<string, unknown>;
  skip: number;
  take: number;
  orderBy: Record<string, 'asc' | 'desc'>;
};

export type CustomerListOrderBy =
  | Prisma.CustomerOrderByWithRelationInput
  | { full_name: Prisma.SortOrder };
