import { Module } from '@nestjs/common';
import { IdentityMiddleware } from 'app/common/middleware/identity.middleware';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/service/auth-token.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';

@Module({
  imports: [PrismaModule],
  controllers: [CustomerController],
  providers: [
    CustomerService,
    PrismaService,
    BcryptService,
    AuthTokenService,
    IdentityMiddleware,
  ],
  exports: [CustomerService],
})
export class CustomerModule {}
