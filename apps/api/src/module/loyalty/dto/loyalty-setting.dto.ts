import {
  loyalty_expiration_mode,
  loyalty_redemption_mode,
} from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

export class UpdateLoyaltySettingDto {
  @IsOptional()
  @IsBoolean()
  is_enabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  money_per_point?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  point_value?: number;

  @IsOptional()
  @IsBoolean()
  award_after_payment?: boolean;

  @IsOptional()
  @IsEnum(loyalty_expiration_mode)
  expiration_mode?: loyalty_expiration_mode;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3650)
  expiration_days?: number;

  @IsOptional()
  @IsEnum(loyalty_redemption_mode)
  redemption_mode?: loyalty_redemption_mode;

  @IsOptional()
  @IsInt()
  @Min(1)
  min_points_to_redeem?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  max_redeem_percent?: number;

  @IsOptional()
  @IsBoolean()
  allow_coupon_stacking?: boolean;
}
