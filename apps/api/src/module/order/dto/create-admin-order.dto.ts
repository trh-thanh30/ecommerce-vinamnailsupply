import { fulfillment_method, payment_method } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDate,
  IsEmail,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateAdminOrderItemDto {
  @IsUUID()
  product_id: string;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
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
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  @IsString()
  @MaxLength(500)
  line_note?: string | null;
}

export enum AdminOrderPaymentType {
  CASH = 'CASH',
  CARD = 'CARD',
  BANK_TRANSFER = 'BANK_TRANSFER',
  STRIPE = 'STRIPE',
  CASH_ON_DELIVERY = 'CASH_ON_DELIVERY',
  MIXED = 'MIXED',
}

export class CreateAdminOrderPaymentAllocationDto {
  @IsIn([
    payment_method.CASH,
    payment_method.CARD,
    payment_method.BANK_TRANSFER,
  ])
  method: payment_method;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount: number;
}

export class CreateAdminOrderPaymentDto {
  @IsEnum(AdminOrderPaymentType)
  type: AdminOrderPaymentType;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => CreateAdminOrderPaymentAllocationDto)
  allocations?: CreateAdminOrderPaymentAllocationDto[];
}

export class CreateAdminOrderDto {
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim()
      ? value.trim().toUpperCase()
      : undefined,
  )
  @IsString()
  @MaxLength(50)
  @Matches(/^[A-Z0-9][A-Z0-9/_-]*$/, {
    message:
      'invoice_number may only contain letters, numbers, hyphens, underscores, and slashes',
  })
  invoice_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  seller_name?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  seller_phone?: string | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  created_at?: Date;

  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? undefined : value,
  )
  @IsUUID()
  customer_id?: string | null;

  @IsOptional()
  @IsEnum(fulfillment_method)
  fulfillment_method: fulfillment_method = fulfillment_method.SHIPPING;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsUUID()
  address_id?: string | null;

  @IsBoolean()
  save_address = true;

  @IsOptional()
  @IsString()
  receiver_name?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? undefined : value,
  )
  @IsEmail()
  email?: string | null;

  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? undefined : value,
  )
  @IsString()
  receiver_phone?: string | null;

  @IsOptional()
  @IsString()
  shipping_address?: string | null;

  @IsOptional()
  @IsString()
  zip_code?: string | null;

  @IsOptional()
  @IsString()
  address_line1?: string | null;

  @IsOptional()
  @IsString()
  address_line2?: string | null;

  @IsOptional()
  @IsString()
  city?: string | null;

  @IsOptional()
  @IsString()
  state?: string | null;

  @IsOptional()
  @IsString()
  country?: string | null;

  @IsOptional()
  @IsString()
  postal_code?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  discount_amount = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  shipping_fee = 0;

  @IsOptional()
  @IsEnum(payment_method)
  payment_method: payment_method = payment_method.CASH_ON_DELIVERY;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateAdminOrderPaymentDto)
  payment?: CreateAdminOrderPaymentDto;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => CreateAdminOrderItemDto)
  items: CreateAdminOrderItemDto[] = [];
}
