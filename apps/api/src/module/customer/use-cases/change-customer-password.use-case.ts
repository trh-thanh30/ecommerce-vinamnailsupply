import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { ConflictError } from 'app/common/response';
import { BcryptService } from 'common/utils/bcrypt.util';
import { ChangeCustomerPasswordDto } from '../dto/change-customer-password.dto';
import { CustomerRepository } from '../repositories/customer.repository';
import {
  assertAdminAccess,
  assertCustomerExists,
} from './customer-business-rules';

@Injectable()
export class ChangeCustomerPasswordUseCase {
  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly bcryptService: BcryptService,
  ) {}

  async execute(id: string, dto: ChangeCustomerPasswordDto, currentUser: User) {
    assertAdminAccess(currentUser);

    const customer = assertCustomerExists(
      await this.customerRepository.findById(id),
    );

    if (!customer.user_id) {
      throw new ConflictError(
        'Guest customer does not have an account password',
      );
    }

    const hashedPassword = await this.bcryptService.hashPassword(dto.password);
    await this.customerRepository.updateUserPassword(
      customer.user_id,
      hashedPassword,
    );

    return this.customerRepository.findByIdWithSelectedUser(id);
  }
}
