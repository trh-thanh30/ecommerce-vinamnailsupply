import { Injectable } from '@nestjs/common';
import { Customer } from '@prisma/client';
import { ForbiddenError } from 'app/common/response';
import { CustomerRepository } from '../repositories/customer.repository';

@Injectable()
export class ResolveCustomerIdentityUseCase {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async execute(options: {
    userId?: string;
    guestId?: string;
    email?: string;
    phone?: string;
    username?: string;
  }): Promise<Customer> {
    const { userId, guestId, email, phone, username } = options;

    if (userId) {
      const customer = await this.customerRepository.findByUserId(userId);
      if (customer) return customer;

      const unlinkedCustomer =
        email || phone
          ? await this.customerRepository.findUnlinkedByEmailOrPhone(
              email,
              phone,
            )
          : null;

      if (unlinkedCustomer) {
        return this.customerRepository.linkCustomerToUser(
          unlinkedCustomer.id,
          userId,
        );
      }

      return this.customerRepository.createUserCustomer({
        userId,
        email,
        phone,
        username,
      });
    }

    if (guestId) {
      return this.resolveOrCreateGuestCustomer(guestId);
    }

    throw new ForbiddenError('Unable to resolve identity');
  }

  findById(id: string) {
    return this.customerRepository.findById(id);
  }

  async findExistingGuestCustomer(guestId: string): Promise<Customer | null> {
    const customer = await this.customerRepository.findGuestById(guestId);

    if (!customer || customer.user_id) return null;

    return customer;
  }

  async resolveOrCreateGuestCustomer(guestId: string): Promise<Customer> {
    const customer = await this.customerRepository.findGuestById(guestId);

    if (customer) {
      if (customer.user_id) {
        throw new ForbiddenError('Guest identity is no longer available');
      }

      return this.customerRepository.updateGuestLastSeen(customer);
    }

    return this.customerRepository.createGuest(guestId);
  }
}
