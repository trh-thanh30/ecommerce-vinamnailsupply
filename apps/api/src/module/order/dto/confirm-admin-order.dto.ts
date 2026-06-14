import { Type } from 'class-transformer';
import {
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';
import { order_status, payment_method, payment_status } from '@prisma/client';

export class ConfirmAdminOrderDto {
  @IsEnum(order_status)
  order_status: order_status;

  @IsEnum(payment_status)
  payment_status: payment_status;

  @IsEnum(payment_method)
  payment_method: payment_method;

  @IsOptional()
  @IsString()
  transaction_id?: string;

  @ValidateIf(
    (dto: ConfirmAdminOrderDto) => dto.payment_status === payment_status.PAID,
  )
  @IsOptional()
  @IsISO8601()
  paid_at?: string;

  @IsOptional()
  @Type(() => Boolean)
  notify_customer?: boolean;
}
