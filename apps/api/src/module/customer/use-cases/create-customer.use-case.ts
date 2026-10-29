import { Injectable } from '@nestjs/common';
import { ConflictError } from 'app/common/response';
import { BcryptService } from 'common/utils/bcrypt.util';
import { CreateCustomerDto } from '../dto/create-customer.dto';
import { CustomerRepository } from '../repositories/customer.repository';

@Injectable()
export class CreateCustomerUseCase {
  constructor(
    private readonly customerRepository: CustomerRepository,
    private readonly bcryptService: BcryptService,
  ) {}

  async execute(dto: CreateCustomerDto) {
    const existingUser =
      await this.customerRepository.findUserByUniqueIdentity(dto);

    if (existingUser) {
      throw new ConflictError('Email, username, or phone already exists');
    }

    const hashedPassword = await this.bcryptService.hashPassword(dto.password);

    return this.customerRepository.createCustomerWithUser(dto, hashedPassword);
  }
}
