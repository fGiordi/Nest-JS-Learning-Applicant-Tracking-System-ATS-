import { IsString, IsNotEmpty, IsArray, IsOptional, ArrayNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateJobDto {
  @ApiProperty({ example: 'Senior Backend Engineer' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'We are looking for a NestJS expert...' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 'Remote' })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiPropertyOptional({ example: ['nestjs', 'typescript', 'remote'], type: [String] })
  @IsOptional()
  @IsArray()
  tags?: string[];
}
