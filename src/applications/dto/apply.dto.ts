import { IsInt, IsUrl, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApplyDto {
  @ApiProperty({ example: 1, description: 'ID of the job to apply to' })
  @IsInt()
  jobId: number;

  @ApiPropertyOptional({ example: 'https://mysite.com/resume.pdf' })
  @IsOptional()
  @IsUrl()
  resumeUrl?: string;

  @ApiPropertyOptional({ example: 'I am very excited about this role...' })
  @IsOptional()
  @IsString()
  coverLetter?: string;
}
