import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateApiKeyDto {
  @ApiPropertyOptional({ example: 'My Production Key' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;
}
