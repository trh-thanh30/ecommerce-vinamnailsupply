import { Injectable } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import {
  ChangedUniqueField,
  CustomerUniqueField,
  CustomerWithUser,
} from '../customer.types';
import { UpdateCustomerDto } from '../dto/update-customer.dto';
import { CustomerRepository } from '../repositories/customer.repository';
import {
  assertAdminAccess,
  assertCustomerExists,
  assertLoyaltyEligible,
} from './customer-business-rules';

@Injectable()
export class UpdateCustomerUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(id: string, dto: UpdateCustomerDto, currentUser: User) {
    assertAdminAccess(currentUser);

    const customer = assertCustomerExists(
      await this.customerRepository.findByIdWithUser(id),
    );

    await this.ensureUniqueFields(dto, customer);
    assertLoyaltyEligible({ ...customer, ...dto });

    return this.customerRepository.updateCustomerAndUser(id, customer, dto);
  }

  private async ensureUniqueFields(
    dto: UpdateCustomerDto,
    customer: CustomerWithUser,
  ) {
    const changedUniqueFields = this.getChangedUniqueFields(dto, customer);

    if (changedUniqueFields.length === 0) {
      return;
    }

    const uniqueFieldFilters = changedUniqueFields.map(([field, value]) => ({
      [field]: value,
    })) as Prisma.CustomerWhereInput[];

    const existingCustomer = await this.customerRepository.findCustomerConflict(
      customer.id,
      uniqueFieldFilters,
    );

    if (existingCustomer) {
      throw new ConflictError('Email, username, or phone already exists');
    }

    if (!customer.user_id) {
      return;
    }

    const existingUser = await this.customerRepository.findUserConflict(
      customer.user_id,
      uniqueFieldFilters as Prisma.UserWhereInput[],
    );

    if (existingUser) {
      throw new ConflictError('Email, username, or phone already exists');
    }
  }

  private getChangedUniqueFields(
    dto: UpdateCustomerDto,
    customer: CustomerWithUser,
  ): ChangedUniqueField[] {
    const uniqueFields: CustomerUniqueField[] = ['email', 'username', 'phone'];

    return uniqueFields.flatMap((field) => {
      const value = dto[field];

      if (
        !value ||
        value === customer[field] ||
        value === customer.user?.[field]
      ) {
        return [];
      }

      return [[field, value]];
    });
  }
}
