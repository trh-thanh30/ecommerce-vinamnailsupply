import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { VatSettingRepository } from './repository/vat-setting.repository';
import { GetVatSettingUseCase } from './use-cases/get-vat-setting.use-case';
import { UpdateVatSettingUseCase } from './use-cases/update-vat-setting.use-case';
import { VatSettingController } from './vat-setting.controller';
import { VatSettingService } from './vat-setting.service';

@Module({
  controllers: [VatSettingController],
  providers: [
    PrismaService,
    VatSettingService,
    VatSettingRepository,
    GetVatSettingUseCase,
    UpdateVatSettingUseCase,
  ],
  exports: [VatSettingService],
})
export class VatSettingModule {}
