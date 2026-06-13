import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsOptional, IsString } from 'class-validator';
import { payment_method, payment_status } from '@prisma/client';

export class UpdateOrderPaymentDto {
  @IsEnum(payment_status)
  payment_status: payment_status;

  @IsOptional()
  @IsEnum(payment_method)
  payment_method?: payment_method;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  transaction_id?: string | null;

  @IsOptional()
  @IsDateString()
  paid_at?: string | null;
}
