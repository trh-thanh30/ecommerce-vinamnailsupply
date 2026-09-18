import { Transform, Type } from 'class-transformer';
import { payment_method } from '@prisma/client';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const trimNullable = ({ value }: { value: unknown }) => {
  if (value === null) return null;
  if (typeof value !== 'string') return value;

  return value.trim() || null;
};

const emptyStringToUndefined = ({ value }: { value: unknown }) =>
  value === '' ? undefined : value;

const trimOptionalString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

export class UpdateAdminOrderItemDto {
  @IsOptional()
  @IsUUID()
  order_item_id?: string;

  @IsUUID()
  product_id: string;

  @IsOptional()
  @Transform(emptyStringToUndefined)
  @IsUUID()
  variant_id?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  quantity: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unit_price: number;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(500)
  line_note?: string | null;
}

export class UpdateAdminOrderDto {
  @IsDateString()
  expected_updated_at: string;

  @IsOptional()
  @IsIn([
    payment_method.CASH,
    payment_method.CARD,
    payment_method.BANK_TRANSFER,
    payment_method.CASH_ON_DELIVERY,
  ])
  payment_method?: payment_method;

  @IsOptional()
  @IsDateString()
  created_at?: string;

  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  edit_reason?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => UpdateAdminOrderItemDto)
  items?: UpdateAdminOrderItemDto[];

  @IsOptional()
  @Transform(emptyStringToUndefined)
  @IsUUID()
  customer_id?: string | null;

  @IsOptional()
  @Transform(emptyStringToUndefined)
  @IsUUID()
  address_id?: string | null;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(160)
  receiver_name?: string | null;

  @IsOptional()
  @Transform(trimNullable)
  @IsEmail()
  @MaxLength(160)
  email?: string | null;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(32)
  receiver_phone?: string | null;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(500)
  shipping_address?: string | null;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(20)
  zip_code?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discount_amount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shipping_fee?: number;

  @IsOptional()
  @Transform(trimNullable)
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
