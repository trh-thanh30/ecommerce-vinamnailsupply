import { Module } from '@nestjs/common';
import { IdentityMiddleware } from 'app/common/middleware/identity.middleware';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisModule } from 'app/database/redis/redis.module';
import { AuthTokenService } from 'app/module/auth/services/auth-token.service';
import { BcryptService } from 'common/utils/bcrypt.util';
import { CustomerController } from './customer.controller';
import { CustomerCleanupTelegramService } from './notifications/customer-cleanup-telegram.service';
import { CustomerRepository } from './repositories/customer.repository';
import { CustomerService } from './services/customer.service';
import { GuestCustomerCleanupService } from './services/guest-customer-cleanup.service';
import { ChangeCustomerPasswordUseCase } from './use-cases/change-customer-password.use-case';
import { CreateCustomerUseCase } from './use-cases/create-customer.use-case';
import { CreateOfflineCustomerUseCase } from './use-cases/create-offline-customer.use-case';
import { DeleteCustomerUseCase } from './use-cases/delete-customer.use-case';
import { GetCustomerUseCase } from './use-cases/get-customer.use-case';
import { ListCustomerOrdersUseCase } from './use-cases/list-customer-orders.use-case';
import { ListCustomersUseCase } from './use-cases/list-customers.use-case';
import { ListLoyaltyEligibleCustomersUseCase } from './use-cases/list-loyalty-eligible-customers.use-case';
import { ResolveCustomerIdentityUseCase } from './use-cases/resolve-customer-identity.use-case';
import { UpdateCustomerLoyaltyUseCase } from './use-cases/update-customer-loyalty.use-case';
import { UpdateCustomerUseCase } from './use-cases/update-customer.use-case';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [CustomerController],
  providers: [
    CustomerService,
    PrismaService,
    BcryptService,
    AuthTokenService,
    IdentityMiddleware,
    GuestCustomerCleanupService,
    CustomerCleanupTelegramService,
    CustomerRepository,
    ResolveCustomerIdentityUseCase,
    CreateCustomerUseCase,
    CreateOfflineCustomerUseCase,
    ListCustomersUseCase,
    GetCustomerUseCase,
    ListLoyaltyEligibleCustomersUseCase,
    UpdateCustomerLoyaltyUseCase,
    ListCustomerOrdersUseCase,
    UpdateCustomerUseCase,
    ChangeCustomerPasswordUseCase,
    DeleteCustomerUseCase,
  ],
  exports: [CustomerService],
})
export class CustomerModule {}
