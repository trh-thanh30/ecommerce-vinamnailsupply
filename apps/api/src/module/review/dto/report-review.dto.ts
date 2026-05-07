import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export const REVIEW_REPORT_REASONS = [
  'SPAM',
  'OFFENSIVE',
  'FAKE',
  'IRRELEVANT',
  'OTHER',
] as const;

export type ReviewReportReason = (typeof REVIEW_REPORT_REASONS)[number];

export class ReportReviewDto {
  @ApiProperty({
    enum: REVIEW_REPORT_REASONS,
    description: 'Reason why the review is being reported',
  })
  @IsString()
  @IsNotEmpty()
  @IsIn(REVIEW_REPORT_REASONS)
  reason: ReviewReportReason;

  @ApiPropertyOptional({
    description: 'Additional report details',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
