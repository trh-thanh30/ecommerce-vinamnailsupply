import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { RedisModule } from 'app/database/redis/redis.module';
import { AssetsModule } from 'app/module/assets/assets.module';
import { InvoiceModule } from 'app/module/order/invoice/invoice.module';
import { ProductModule } from 'app/module/product/product.module';
import { InvoiceSettingService } from './invoice-setting.service';
import { SettingsController } from './settings.controller';
import { StorefrontSettingService } from './storefront-setting.service';
import { StorefrontHomepageController } from './storefront-homepage.controller';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    InvoiceModule,
    AssetsModule,
    ProductModule,
  ],
  controllers: [SettingsController, StorefrontHomepageController],
  providers: [InvoiceSettingService, StorefrontSettingService],
  exports: [InvoiceSettingService, StorefrontSettingService],
})
export class SettingsModule {}
