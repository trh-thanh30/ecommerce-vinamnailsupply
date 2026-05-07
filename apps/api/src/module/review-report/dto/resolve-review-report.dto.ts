import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ResolveReviewReportDto {
  @ApiPropertyOptional({
    description: 'Admin note for the moderation decision',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  resolution_note?: string;
}
