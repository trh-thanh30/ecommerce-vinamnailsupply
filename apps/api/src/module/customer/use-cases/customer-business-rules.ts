import { User, user_role } from '@prisma/client';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from 'app/common/response';
import { CustomerWithUser } from '../customer.types';

export function assertAdminAccess(currentUser: User) {
  if (
    currentUser.role !== user_role.ADMIN &&
    currentUser.role !== user_role.STAFF
  ) {
    throw new ForbiddenError(
      'You do not have permission to access this resource.',
    );
  }
}

export function assertCustomerExists<T>(customer: T | null): T {
  if (!customer) {
    throw new NotFoundError('Customer not found');
  }

  return customer;
}

export function assertLoyaltyEligible(customer: CustomerWithUser) {
  if (customer.loyalty_enabled && !customer.user_id) {
    throw new BadRequestError(
      'Loyalty points can only be enabled for registered customers',
    );
  }
}
