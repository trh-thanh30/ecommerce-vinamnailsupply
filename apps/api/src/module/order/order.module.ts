import { Module } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { GenerateOrderCodeUseCase } from './use-case/gen-code.usercase';
import { OrderAdminService } from './order-admin.service';

@Module({
  controllers: [OrderController],
  providers: [
    OrderService,
    OrderAdminService,
    PrismaService,
    GenerateOrderCodeUseCase,
  ],
  exports: [OrderService, OrderAdminService],
})
export class OrderModule {}
