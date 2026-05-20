import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SearchJobsDto {
  @ApiPropertyOptional({ example: 'engineer', description: 'Full-text search on title/description' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ example: 'Remote', description: 'Filter by location' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 'nestjs', description: 'Filter by tag' })
  @IsOptional()
  @IsString()
  tag?: string;
}
