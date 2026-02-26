import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateTagDto {
  @ApiProperty({ description: 'Tag name', example: 'New Arrival' })
  @IsString()
  @IsNotEmpty({ message: 'Tag name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'Tag slug' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ description: 'Tag description' })
  @IsString()
  @IsOptional()
  description?: string;
}
