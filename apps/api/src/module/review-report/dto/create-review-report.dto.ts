import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { review_report_reason } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateReviewReportDto {
  @ApiProperty({
    enum: review_report_reason,
    description: 'Reason why the review is being reported',
  })
  @IsEnum(review_report_reason)
  reason: review_report_reason;

  @ApiPropertyOptional({
    description: 'Additional report details',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
