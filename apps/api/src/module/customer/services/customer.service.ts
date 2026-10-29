import { Injectable } from '@nestjs/common';
import { Customer, User } from '@prisma/client';
import { CustomerListQuery, CustomerOrdersQuery } from '../customer.types';
import { ChangeCustomerPasswordDto } from '../dto/change-customer-password.dto';
import { CreateCustomerDto } from '../dto/create-customer.dto';
import { CreateOfflineCustomerDto } from '../dto/create-offline-customer.dto';
import { UpdateCustomerLoyaltyDto } from '../dto/update-customer-loyalty.dto';
import { UpdateCustomerDto } from '../dto/update-customer.dto';
import { ChangeCustomerPasswordUseCase } from '../use-cases/change-customer-password.use-case';
import { CreateCustomerUseCase } from '../use-cases/create-customer.use-case';
import { CreateOfflineCustomerUseCase } from '../use-cases/create-offline-customer.use-case';
import { DeleteCustomerUseCase } from '../use-cases/delete-customer.use-case';
import { GetCustomerUseCase } from '../use-cases/get-customer.use-case';
import { ListCustomerOrdersUseCase } from '../use-cases/list-customer-orders.use-case';
import { ListCustomersUseCase } from '../use-cases/list-customers.use-case';
import { ListLoyaltyEligibleCustomersUseCase } from '../use-cases/list-loyalty-eligible-customers.use-case';
import { ResolveCustomerIdentityUseCase } from '../use-cases/resolve-customer-identity.use-case';
import { UpdateCustomerLoyaltyUseCase } from '../use-cases/update-customer-loyalty.use-case';
import { UpdateCustomerUseCase } from '../use-cases/update-customer.use-case';

@Injectable()
export class CustomerService {
  constructor(
    private readonly resolveCustomerIdentityUseCase: ResolveCustomerIdentityUseCase,
    private readonly createCustomerUseCase: CreateCustomerUseCase,
    private readonly createOfflineCustomerUseCase: CreateOfflineCustomerUseCase,
    private readonly listCustomersUseCase: ListCustomersUseCase,
    private readonly getCustomerUseCase: GetCustomerUseCase,
    private readonly listLoyaltyEligibleCustomersUseCase: ListLoyaltyEligibleCustomersUseCase,
    private readonly updateCustomerLoyaltyUseCase: UpdateCustomerLoyaltyUseCase,
    private readonly listCustomerOrdersUseCase: ListCustomerOrdersUseCase,
    private readonly updateCustomerUseCase: UpdateCustomerUseCase,
    private readonly changeCustomerPasswordUseCase: ChangeCustomerPasswordUseCase,
    private readonly deleteCustomerUseCase: DeleteCustomerUseCase,
  ) {}

  resolveOrCreateCustomer(options: {
    userId?: string;
    guestId?: string;
    email?: string;
    phone?: string;
    username?: string;
  }): Promise<Customer> {
    return this.resolveCustomerIdentityUseCase.execute(options);
  }

  findById(id: string): Promise<Customer | null> {
    return this.resolveCustomerIdentityUseCase.findById(id);
  }

  findExistingGuestCustomer(guestId: string): Promise<Customer | null> {
    return this.resolveCustomerIdentityUseCase.findExistingGuestCustomer(
      guestId,
    );
  }

  resolveOrCreateGuestCustomer(guestId: string): Promise<Customer> {
    return this.resolveCustomerIdentityUseCase.resolveOrCreateGuestCustomer(
      guestId,
    );
  }

  create(dto: CreateCustomerDto) {
    return this.createCustomerUseCase.execute(dto);
  }

  createOffline(dto: CreateOfflineCustomerDto) {
    return this.createOfflineCustomerUseCase.execute(dto);
  }

  findAll(query: CustomerListQuery, currentUser: User) {
    return this.listCustomersUseCase.execute(query, currentUser);
  }

  findOne(id: string, currentUser: User) {
    return this.getCustomerUseCase.execute(id, currentUser);
  }

  findLoyaltyEligible(currentUser: User) {
    return this.listLoyaltyEligibleCustomersUseCase.execute(currentUser);
  }

  updateLoyaltyEnabled(dto: UpdateCustomerLoyaltyDto, currentUser: User) {
    return this.updateCustomerLoyaltyUseCase.execute(dto, currentUser);
  }

  findOrders(id: string, query: CustomerOrdersQuery, currentUser: User) {
    return this.listCustomerOrdersUseCase.execute(id, query, currentUser);
  }

  update(id: string, dto: UpdateCustomerDto, currentUser: User) {
    return this.updateCustomerUseCase.execute(id, dto, currentUser);
  }

  changePassword(
    id: string,
    dto: ChangeCustomerPasswordDto,
    currentUser: User,
  ) {
    return this.changeCustomerPasswordUseCase.execute(id, dto, currentUser);
  }

  remove(id: string, currentUser: User) {
    return this.deleteCustomerUseCase.execute(id, currentUser);
  }
}
