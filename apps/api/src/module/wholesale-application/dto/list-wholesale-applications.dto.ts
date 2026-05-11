import { wholesale_application_status } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export const WHOLESALE_APPLICATION_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'status',
  'business_name',
  'email',
] as const;

export type WholesaleApplicationSortField =
  (typeof WHOLESALE_APPLICATION_SORT_FIELDS)[number];

export class ListWholesaleApplicationsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsEnum(wholesale_application_status)
  status?: wholesale_application_status;

  @IsOptional()
  @IsUUID('4')
  customer_id?: string;

  @IsOptional()
  @IsEnum(WHOLESALE_APPLICATION_SORT_FIELDS)
  sort_by?: WholesaleApplicationSortField;

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sort?: 'asc' | 'desc';
}
