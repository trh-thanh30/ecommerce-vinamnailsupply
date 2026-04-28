import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { ShippingRepository } from './repository/shipping-fee.repository';
import { ShippingService } from './service/shipping-fee.service';
import { ShippingController } from './shipping-fee.controller';
import { GetShippingQuoteUseCase } from './use-cases/get-shipping-quote.use-case';

@Module({
  imports: [PrismaModule],
  controllers: [ShippingController],
  providers: [ShippingService, ShippingRepository, GetShippingQuoteUseCase],
  exports: [ShippingService],
})
export class ShippingModule {}
