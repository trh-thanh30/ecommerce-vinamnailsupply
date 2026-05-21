import { coupon_rule_type, coupon_type, discount_target } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CouponQuantityTierDto {
  @IsInt()
  @Min(1)
  min_quantity: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  discount_value: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  max_discount?: number | null;
}

export class CreateCouponDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsEnum(coupon_type)
  type: coupon_type;

  @IsEnum(coupon_rule_type)
  @IsOptional()
  rule_type?: coupon_rule_type;

  @IsEnum(discount_target)
  @IsOptional()
  target?: discount_target;

  @IsNumber()
  @Min(0)
  discount_value: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  max_discount?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  min_order_value?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  usage_limit?: number;

  @IsNumber()
  @IsOptional()
  @Min(1)
  per_user_limit?: number;

  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @IsDateString()
  @IsOptional()
  start_at?: string | null;

  @IsDateString()
  @IsOptional()
  end_at?: string | null;

  @IsBoolean()
  @IsOptional()
  allow_coupon_stacking?: boolean;

  @IsBoolean()
  @IsOptional()
  allow_loyalty_stacking?: boolean;

  @IsString({ each: true })
  @IsOptional()
  product_ids?: string[];

  @IsString({ each: true })
  @IsOptional()
  category_ids?: string[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CouponQuantityTierDto)
  @IsOptional()
  quantity_tiers?: CouponQuantityTierDto[];
}

export class UpdateCouponDto extends PartialType(CreateCouponDto) {}
