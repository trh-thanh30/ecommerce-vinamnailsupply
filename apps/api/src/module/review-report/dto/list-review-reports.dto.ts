import { review_report_reason, review_report_status } from '@prisma/client';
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

export const REVIEW_REPORT_SORT_FIELDS = [
  'created_at',
  'updated_at',
  'status',
] as const;

export type ReviewReportSortField = (typeof REVIEW_REPORT_SORT_FIELDS)[number];

export class ListReviewReportsDto {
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
  @IsEnum(review_report_status)
  status?: review_report_status;

  @IsOptional()
  @IsEnum(review_report_reason)
  reason?: review_report_reason;

  @IsOptional()
  @IsUUID('4')
  review_id?: string;

  @IsOptional()
  @IsUUID('4')
  product_id?: string;

  @IsOptional()
  @IsUUID('4')
  reporter_user_id?: string;

  @IsOptional()
  @IsEnum(REVIEW_REPORT_SORT_FIELDS)
  sort_by?: ReviewReportSortField;

  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sort?: 'asc' | 'desc';
}
