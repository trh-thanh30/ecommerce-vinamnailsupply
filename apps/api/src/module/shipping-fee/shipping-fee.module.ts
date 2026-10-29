import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { ShippingSettingModule } from 'app/module/shipping-setting/shipping-setting.module';
import { ShippingRepository } from './repositories/shipping-fee.repository';
import { ShippingService } from './services/shipping-fee.service';
import { ShippingController } from './shipping-fee.controller';
import { GetShippingQuoteUseCase } from './use-cases/get-shipping-quote.use-case';

@Module({
  imports: [PrismaModule, ShippingSettingModule],
  controllers: [ShippingController],
  providers: [ShippingService, ShippingRepository, GetShippingQuoteUseCase],
  exports: [ShippingService],
})
export class ShippingModule {}
