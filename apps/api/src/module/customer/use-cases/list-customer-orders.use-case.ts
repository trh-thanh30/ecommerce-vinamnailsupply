import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { CustomerOrdersQuery } from '../customer.types';
import { CustomerRepository } from '../repositories/customer.repository';
import {
  assertAdminAccess,
  assertCustomerExists,
} from './customer-business-rules';

@Injectable()
export class ListCustomerOrdersUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(id: string, query: CustomerOrdersQuery, currentUser: User) {
    assertAdminAccess(currentUser);
    assertCustomerExists(await this.customerRepository.findById(id));

    return this.customerRepository.findOrders(id, query);
  }
}
