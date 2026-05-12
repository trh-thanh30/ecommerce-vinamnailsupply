import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';

const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateWholesaleApplicationDto {
  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  full_name: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(160)
  email: string;

  @Transform(trimText)
  @IsString()
  @MinLength(6)
  @MaxLength(32)
  @Matches(/^[0-9+\s-]{10,15}$/, {
    message: 'Invalid phone number',
  })
  phone: string;

  @Transform(trimText)
  @IsString()
  @MinLength(3)
  @MaxLength(12)
  postcode: string;

  @Transform(trimText)
  @IsString()
  @MinLength(5)
  @MaxLength(255)
  address: string;

  @Transform(trimText)
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  business_name: string;

  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(1000)
  message?: string;
}
