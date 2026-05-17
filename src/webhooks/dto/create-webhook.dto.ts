import { IsUrl } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateWebhookDto {
  @ApiProperty({ example: 'https://yoursite.com/webhook' })
  @IsUrl()
  url: string;
}
