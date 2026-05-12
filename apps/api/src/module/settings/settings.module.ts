import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { AssetsModule } from 'app/module/assets/assets.module';
import { InvoiceModule } from 'app/module/order/invoice/invoice.module';
import { InvoiceSettingService } from './invoice-setting.service';
import { SettingsController } from './settings.controller';
import { StorefrontSettingService } from './storefront-setting.service';

@Module({
  imports: [PrismaModule, InvoiceModule, AssetsModule],
  controllers: [SettingsController],
  providers: [InvoiceSettingService, StorefrontSettingService],
  exports: [InvoiceSettingService, StorefrontSettingService],
})
export class SettingsModule {}
