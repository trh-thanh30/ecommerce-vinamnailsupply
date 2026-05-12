import { Match } from 'app/common/decorators';
import { customer_tier } from '@prisma/client';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateCustomerDto {
  @IsEmail()
  @IsNotEmpty({
    message: 'Email is required',
  })
  email: string;

  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @IsNotEmpty()
  @Match('password', { message: 'Confirm password does not match' })
  confirmPassword: string;

  @IsString()
  @IsNotEmpty({
    message: 'Username is required',
  })
  username: string;

  @IsString()
  @IsNotEmpty({
    message: 'Full name is required',
  })
  full_name: string;

  @IsString()
  @IsNotEmpty()
  phone: string;

  @IsString()
  @IsOptional()
  avatar_url: string;

  @IsOptional()
  @IsEnum(customer_tier)
  customer_tier?: customer_tier;

  @IsOptional()
  @IsBoolean()
  loyalty_enabled?: boolean;
}
