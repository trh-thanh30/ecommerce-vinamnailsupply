import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Roles } from 'app/common/decorators/roles.decorator';
import { UpdateInvoiceSettingDto } from './dto/invoice-setting.dto';
import { InvoiceSettingService } from './invoice-setting.service';

@Controller('settings')
@Roles([user_role.ADMIN, user_role.STAFF])
export class SettingsController {
  constructor(private readonly invoiceSettingService: InvoiceSettingService) {}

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
