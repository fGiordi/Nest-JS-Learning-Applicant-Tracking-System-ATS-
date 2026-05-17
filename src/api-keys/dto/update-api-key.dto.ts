import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateApiKeyDto {
  @ApiPropertyOptional({ example: 'Production Key' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;
}
