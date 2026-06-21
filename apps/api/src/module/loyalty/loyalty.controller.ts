import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { Permission } from 'app/common/authorization/permission.constants';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { RequirePermissions } from 'app/common/decorators/permissions.decorator';
import {
  AdjustLoyaltyPointsDto,
  LoyaltyLedgerQueryDto,
  PreviewLoyaltyRedemptionDto,
  RedeemLoyaltyPointsDto,
} from './dto/loyalty.dto';
import { UpdateLoyaltySettingDto } from './dto/loyalty-setting.dto';
import { LoyaltyService } from './loyalty.service';

@Controller('loyalty')
export class LoyaltyController {
  constructor(private readonly loyaltyService: LoyaltyService) {}

  @RequirePermissions(Permission.LOYALTY_SETTINGS_READ)
  @Get('settings')
  getSetting() {
    return this.loyaltyService.getSetting();
  }

  @RequirePermissions(Permission.LOYALTY_SETTINGS_UPDATE)
  @Put('settings')
  updateSetting(@Body() dto: UpdateLoyaltySettingDto) {
    return this.loyaltyService.updateSetting(dto);
  }

  @Get('me')
  getMyLoyalty(@CurrentCustomerId() customerId: string) {
    return this.loyaltyService.getCustomerLoyalty(customerId);
  }

  @Post('preview-redemption')
  previewRedemption(
    @CurrentCustomerId() customerId: string,
    @Body() dto: PreviewLoyaltyRedemptionDto,
  ) {
    return this.loyaltyService.previewRedemption(customerId, dto);
  }

  @Post('redeem')
  redeem(
    @CurrentCustomerId() customerId: string,
    @Body() dto: RedeemLoyaltyPointsDto,
  ) {
    return this.loyaltyService.redeemPoints(customerId, dto);
  }

  @RequirePermissions(Permission.LOYALTY_CUSTOMER_READ)
  @Get('customers/:customerId')
  getCustomerLoyalty(@Param('customerId') customerId: string) {
    return this.loyaltyService.getCustomerLoyalty(customerId);
  }

  @RequirePermissions(Permission.LOYALTY_CUSTOMER_READ)
  @Get('customers/:customerId/ledger')
  listCustomerLedger(
    @Param('customerId') customerId: string,
    @Query() query: LoyaltyLedgerQueryDto,
  ) {
    return this.loyaltyService.listCustomerLedger(customerId, query);
  }

  @RequirePermissions(Permission.LOYALTY_ADJUST)
  @Post('customers/:customerId/adjust')
  adjustCustomerPoints(
    @Param('customerId') customerId: string,
    @Body() dto: AdjustLoyaltyPointsDto,
  ) {
    return this.loyaltyService.adjustCustomerPoints(customerId, dto);
  }

  @RequirePermissions(Permission.LOYALTY_AWARD)
  @Post('orders/:orderId/award')
  awardOrderPoints(@Param('orderId') orderId: string) {
    return this.loyaltyService.awardOrderPoints(orderId);
  }
}
