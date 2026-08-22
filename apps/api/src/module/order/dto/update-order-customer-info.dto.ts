import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trimOptional = ({ value }: { value: unknown }) => {
  if (value === null) return null;
  if (typeof value !== 'string') return value;

  const trimmed = value.trim();
  return trimmed || null;
};

export class UpdateOrderCustomerInfoDto {
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  @MaxLength(500)
  edit_reason?: string;

  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  receiver_name?: string | null;

  @Transform(trimOptional)
  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  email?: string | null;

  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(32)
  receiver_phone?: string | null;

  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  shipping_address?: string | null;

  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  zip_code?: string | null;

  @Transform(trimOptional)
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
