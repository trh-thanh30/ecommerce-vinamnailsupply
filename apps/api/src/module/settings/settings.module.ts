import { Module } from '@nestjs/common';
import { PrismaModule } from 'app/database/prisma/prisma.module';
import { InvoiceModule } from 'app/module/order/invoice/invoice.module';
import { InvoiceSettingService } from './invoice-setting.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [PrismaModule, InvoiceModule],
  controllers: [SettingsController],
  providers: [InvoiceSettingService],
  exports: [InvoiceSettingService],
})
export class SettingsModule {}
