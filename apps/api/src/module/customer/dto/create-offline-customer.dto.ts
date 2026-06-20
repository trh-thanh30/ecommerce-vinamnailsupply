import { customer_tier } from '@prisma/client';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateOfflineCustomerDto {
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? undefined : value,
  )
  @IsEmail()
  email?: string | null;

  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null ? undefined : value,
  )
  @IsString()
  phone?: string | null;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsOptional()
  @IsString()
  address_line2?: string | null;

  @IsString()
  @IsNotEmpty()
  city: string;

  @IsOptional()
  @IsString()
  state?: string | null;

  @IsString()
  @IsNotEmpty()
  country: string;

  @IsString()
  @IsNotEmpty()
  postcode: string;

  @IsOptional()
  @IsString()
  shipping_address?: string | null;

  @IsOptional()
  @IsEnum(customer_tier)
  customer_tier?: customer_tier;
}
