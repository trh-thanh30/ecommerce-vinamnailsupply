import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { UpdateInvoiceSettingDto } from './dto/invoice-setting.dto';
import { UpdateStorefrontSettingDto } from './dto/storefront-setting.dto';
import { InvoiceSettingService } from './invoice-setting.service';
import { StorefrontSettingService } from './storefront-setting.service';

@Controller('settings')
@Roles([user_role.ADMIN, user_role.STAFF])
export class SettingsController {
  constructor(
    private readonly invoiceSettingService: InvoiceSettingService,
    private readonly storefrontSettingService: StorefrontSettingService,
  ) {}

  @Get('storefront')
  @Public()
  getStorefrontSetting() {
    return this.storefrontSettingService.getSetting();
  }

  @Put('storefront')
  updateStorefrontSetting(@Body() dto: UpdateStorefrontSettingDto) {
    return this.storefrontSettingService.updateSetting(dto);
  }

  @Get('invoice')
  getInvoiceSetting() {
    return this.invoiceSettingService.getSetting();
  }

  @Put('invoice')
  updateInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.updateSetting(dto);
  }

  @Post('invoice/preview')
  previewInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.previewSetting(dto);
  }
}
