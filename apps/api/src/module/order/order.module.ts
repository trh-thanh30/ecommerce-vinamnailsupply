import { Module } from '@nestjs/common';
import { EmailModule } from 'app/module/email/email.module';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { GenerateOrderCodeUseCase } from './use-case/gen-code.usercase';
import { OrderAdminService } from './order-admin.service';
import { OrderNotificationService } from './order-notification.service';

@Module({
  imports: [EmailModule],
  controllers: [OrderController],
  providers: [
    OrderService,
    OrderAdminService,
    OrderNotificationService,
    PrismaService,
    GenerateOrderCodeUseCase,
  ],
  exports: [OrderService, OrderAdminService, OrderNotificationService],
})
export class OrderModule {}
