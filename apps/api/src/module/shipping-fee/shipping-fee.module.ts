import { Module } from '@nestjs/common';
import { ShippingFeeService } from './shipping-fee.service';
import { ShippingFeeController } from './shipping-fee.controller';
import { PrismaService } from 'app/database/prisma/prisma.service';

@Module({
  controllers: [ShippingFeeController],
  providers: [ShippingFeeService, PrismaService],
  exports: [ShippingFeeService],
})
export class ShippingFeeModule {}
