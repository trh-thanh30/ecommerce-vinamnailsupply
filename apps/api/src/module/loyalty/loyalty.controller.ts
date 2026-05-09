import { Body, Controller, Get, Param, Post, Put, Query } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { CurrentCustomerId } from 'app/common/decorators/customer.decorator';
import { Roles } from 'app/common/decorators/roles.decorator';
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

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get('settings')
  getSetting() {
    return this.loyaltyService.getSetting();
  }

  @Roles([user_role.ADMIN])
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

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get('customers/:customerId')
  getCustomerLoyalty(@Param('customerId') customerId: string) {
    return this.loyaltyService.getCustomerLoyalty(customerId);
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Get('customers/:customerId/ledger')
  listCustomerLedger(
    @Param('customerId') customerId: string,
    @Query() query: LoyaltyLedgerQueryDto,
  ) {
    return this.loyaltyService.listCustomerLedger(customerId, query);
  }

  @Roles([user_role.ADMIN])
  @Post('customers/:customerId/adjust')
  adjustCustomerPoints(
    @Param('customerId') customerId: string,
    @Body() dto: AdjustLoyaltyPointsDto,
  ) {
    return this.loyaltyService.adjustCustomerPoints(customerId, dto);
  }

  @Roles([user_role.ADMIN, user_role.STAFF])
  @Post('orders/:orderId/award')
  awardOrderPoints(@Param('orderId') orderId: string) {
    return this.loyaltyService.awardOrderPoints(orderId);
  }
}
