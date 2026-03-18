import { coupon_type, discount_target } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateCouponDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsEnum(coupon_type)
  type: coupon_type;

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
  start_at?: string;

  @IsDateString()
  @IsOptional()
  end_at?: string;

  @IsString({ each: true })
  @IsOptional()
  product_ids?: string[];

  @IsString({ each: true })
  @IsOptional()
  category_ids?: string[];
}

export class UpdateCouponDto extends PartialType(CreateCouponDto) {}
