import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { type User as UserEntity } from '@prisma/client';
import { Permission } from 'app/common/authorization/permission.constants';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { UpdateInvoiceSettingDto } from './dto/invoice-setting.dto';
import {
  UpdateStorefrontHeroBannersDto,
  UpdateStorefrontSettingDto,
} from './dto/storefront-setting.dto';
import { InvoiceSettingService } from './invoice-setting.service';
import { StorefrontSettingService } from './storefront-setting.service';

@Controller('settings')
@RequirePermissions(Permission.SETTINGS_READ)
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
  @RequirePermissions(Permission.SETTINGS_UPDATE)
  updateStorefrontSetting(@Body() dto: UpdateStorefrontSettingDto) {
    return this.storefrontSettingService.updateSetting(dto);
  }

  @Put('storefront/banners')
  @RequirePermissions(Permission.SETTINGS_UPDATE)
  updateStorefrontHeroBanners(@Body() dto: UpdateStorefrontHeroBannersDto) {
    return this.storefrontSettingService.updateHeroBanners(dto);
  }

  @Post('storefront/banners/upload')
  @RequirePermissions(Permission.SETTINGS_UPDATE)
  @UseInterceptors(FileInterceptor('file'))
  uploadStorefrontHeroBanner(
    @User() user: UserEntity,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.storefrontSettingService.uploadHeroBannerImage(user, file);
  }

  @Get('invoice')
  getInvoiceSetting() {
    return this.invoiceSettingService.getSetting();
  }

  @Put('invoice')
  @RequirePermissions(Permission.SETTINGS_UPDATE)
  updateInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.updateSetting(dto);
  }

  @Post('invoice/preview')
  @RequirePermissions(Permission.SETTINGS_UPDATE)
  previewInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.previewSetting(dto);
  }
}
