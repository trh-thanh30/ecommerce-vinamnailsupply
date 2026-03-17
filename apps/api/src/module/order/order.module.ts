import { Module } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { GenerateOrderCodeUseCase } from './use-case/gen-code.usercase';

@Module({
  controllers: [OrderController],
  providers: [OrderService, PrismaService, GenerateOrderCodeUseCase],
  exports: [OrderService],
})
export class OrderModule {}
