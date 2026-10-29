import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UpdateLoyaltySettingDto } from '../dto/loyalty-setting.dto';
import {
  LoyaltyRepository,
  type LoyaltySettingUpdateData,
} from '../repositories/loyalty.repository';

@Injectable()
export class UpdateLoyaltySettingUseCase {
  constructor(private readonly loyaltyRepository: LoyaltyRepository) {}

  execute(dto: UpdateLoyaltySettingDto) {
    const data: LoyaltySettingUpdateData = {};

    if (dto.is_enabled !== undefined) data.is_enabled = dto.is_enabled;
    if (dto.money_per_point !== undefined) {
      data.money_per_point = new Prisma.Decimal(dto.money_per_point);
    }
    if (dto.point_value !== undefined) {
      data.point_value = new Prisma.Decimal(dto.point_value);
    }
    if (dto.award_after_payment !== undefined) {
      data.award_after_payment = dto.award_after_payment;
    }
    if (dto.expiration_mode !== undefined) {
      data.expiration_mode = dto.expiration_mode;
    }
    if (dto.expiration_days !== undefined) {
      data.expiration_days = dto.expiration_days;
    }
    if (dto.redemption_mode !== undefined) {
      data.redemption_mode = dto.redemption_mode;
    }
    if (dto.min_points_to_redeem !== undefined) {
      data.min_points_to_redeem = dto.min_points_to_redeem;
    }
    if (dto.max_redeem_percent !== undefined) {
      data.max_redeem_percent = dto.max_redeem_percent;
    }
    if (dto.allow_coupon_stacking !== undefined) {
      data.allow_coupon_stacking = dto.allow_coupon_stacking;
    }

    return this.loyaltyRepository.updateSetting(data);
  }
}
