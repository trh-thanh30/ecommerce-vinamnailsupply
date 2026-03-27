// payment/dto/create-payment.dto.ts
import { payment_method } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  ArrayMinSize,
} from 'class-validator';

export class CreatePaymentDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Phải chọn ít nhất 1 sản phẩm để thanh toán' })
  @IsUUID('all', { each: true })
  selected_item_ids: string[]; // ← CartItem IDs, không phải product IDs

  @IsOptional()
  @IsUUID()
  address_id?: string;

  @IsOptional()
  @IsString()
  coupon_code?: string;

  @IsOptional()
  @IsEnum(payment_method)
  payment_method?: payment_method;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  first_name?: string;

  @IsOptional()
  @IsString()
  last_name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address_line1?: string;

  @IsOptional()
  @IsString()
  address_line2?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  postal_code?: string;
}
