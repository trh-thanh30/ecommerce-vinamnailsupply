import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { customer_tier, tax_mode } from '@prisma/client';
import { ManualOrderItemDto } from './manual-order-item.dto';

export class CreateManualOrderDto {
  @IsUUID()
  customer_id: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsUUID()
  address_id?: string | null;

  @IsOptional()
  @IsString()
  invoice_number?: string;

  @IsOptional()
  @IsDateString()
  invoice_date?: string;

  @IsOptional()
  @IsEnum(customer_tier)
  customer_tier?: customer_tier;

  @IsString()
  @IsNotEmpty()
  receiver_name: string;

  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  receiver_phone: string;

  @IsString()
  @IsNotEmpty()
  shipping_address: string;

  @IsString()
  @IsNotEmpty()
  zip_code: string;

  @IsString()
  @IsNotEmpty()
  address_line1: string;

  @IsOptional()
  @IsString()
  address_line2?: string;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsString()
  @IsNotEmpty()
  country: string;

  @IsString()
  @IsNotEmpty()
  postal_code: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discount_amount = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shipping_fee = 0;

  @IsBoolean()
  vat_enabled = false;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  vat_rate = 0;

  @IsOptional()
  @IsString()
  vat_label?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  vat_amount = 0;

  @IsEnum(tax_mode)
  tax_mode = tax_mode.INCLUDED;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  total_amount: number;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ManualOrderItemDto)
  items: ManualOrderItemDto[] = [];
}

export class UpdateManualOrderDto extends CreateManualOrderDto {}
