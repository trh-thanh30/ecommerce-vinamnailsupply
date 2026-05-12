import { Prisma, loyalty_transaction_type } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AdjustLoyaltyPointsDto {
  @IsInt()
  @Min(-1_000_000)
  @Max(1_000_000)
  points: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;

  @IsOptional()
  @IsObject()
  metadata?: Prisma.InputJsonObject;
}

export class PreviewLoyaltyRedemptionDto {
  @IsInt()
  @Min(1)
  points: number;

  @IsNumber()
  @Min(0)
  subtotal: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping_fee?: number;
}

export class RedeemLoyaltyPointsDto {
  @IsUUID()
  order_id: string;

  @IsInt()
  @Min(1)
  points: number;

  @IsNumber()
  @Min(0)
  monetary_value: number;
}

export class LoyaltyLedgerQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsEnum(loyalty_transaction_type)
  type?: loyalty_transaction_type;
}
