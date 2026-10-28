import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { RedisModule } from 'app/database/redis/redis.module';
import { AssetsModule } from 'app/module/assets/assets.module';
import { InvoiceModule } from 'app/module/order/invoice/invoice.module';
import { ProductModule } from 'app/module/product/product.module';
import { SettingsController } from './controllers/settings.controller';
import { StorefrontHomepageController } from './controllers/storefront-homepage.controller';
import { HomepageProductSectionService } from './services/homepage-product-section.service';
import { InvoiceSettingService } from './services/invoice-setting.service';
import { StorefrontBannerService } from './services/storefront-banner.service';
import { StorefrontCacheService } from './services/storefront-cache.service';
import { StorefrontHomepageService } from './services/storefront-homepage.service';
import { StorefrontHomepageEditorService } from './services/storefront-homepage-editor.service';
import { StorefrontSettingReaderService } from './services/storefront-setting-reader.service';
import { StorefrontSettingService } from './services/storefront-setting.service';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    InvoiceModule,
    AssetsModule,
    ProductModule,
  ],
  controllers: [SettingsController, StorefrontHomepageController],
  providers: [
    InvoiceSettingService,
    StorefrontSettingReaderService,
    StorefrontCacheService,
    StorefrontHomepageService,
    StorefrontHomepageEditorService,
    HomepageProductSectionService,
    StorefrontBannerService,
    StorefrontSettingService,
  ],
  exports: [InvoiceSettingService, StorefrontSettingService],
})
export class SettingsModule {}
