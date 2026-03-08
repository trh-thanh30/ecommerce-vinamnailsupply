import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AuthTokenService } from 'app/module/auth/service/auth-token.service';
import { CustomerController } from './customer.controller';
import { CustomerService } from './customer.service';

@Module({
  imports: [PrismaModule],
  controllers: [CustomerController],
  providers: [CustomerService, PrismaService, AuthTokenService],
})
export class CustomerModule {}
