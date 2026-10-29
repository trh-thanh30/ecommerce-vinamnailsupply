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
import { type User as UserEntity, user_role } from '@prisma/client';
import { Public } from 'app/common/decorators/public.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
import { User } from 'app/common/decorators/user.decorator';
import { UpdateInvoiceSettingDto } from '../dto/invoice-setting.dto';
import {
  PreviewHomepageProductSectionDto,
  SaveStorefrontHomepageDto,
  UpdateStorefrontHeroBannersDto,
  UpdateStorefrontSettingDto,
} from '../dto/storefront-setting.dto';
import { InvoiceSettingService } from '../services/invoice-setting.service';
import { StorefrontSettingService } from '../services/storefront-setting.service';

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

  @Put('storefront/homepage')
  @Roles([user_role.ADMIN])
  saveStorefrontHomepage(@Body() dto: SaveStorefrontHomepageDto) {
    return this.storefrontSettingService.saveHomepage(dto);
  }

  @Post('storefront/homepage-sections/preview')
  @Roles([user_role.ADMIN])
  previewHomepageProductSection(
    @Body() dto: PreviewHomepageProductSectionDto,
    @User() user: UserEntity,
  ) {
    return this.storefrontSettingService.previewHomepageProductSection(dto, {
      role: user.role,
    });
  }

  @Put('storefront/banners')
  updateStorefrontHeroBanners(@Body() dto: UpdateStorefrontHeroBannersDto) {
    return this.storefrontSettingService.updateHeroBanners(dto);
  }

  @Post('storefront/banners/upload')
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
  updateInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.updateSetting(dto);
  }

  @Post('invoice/preview')
  previewInvoiceSetting(@Body() dto: UpdateInvoiceSettingDto) {
    return this.invoiceSettingService.previewSetting(dto);
  }
}
