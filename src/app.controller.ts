import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiOperation } from '@nestjs/swagger';
import { ApiKeyGuard } from './api-keys/guards/api-key.guard';
import { UsageInterceptor } from './usage/interceptors/usage.interceptor';

@ApiTags('demo')
@Controller()
export class AppController {
  @ApiOperation({ summary: 'Protected endpoint — requires x-api-key header' })
  @ApiSecurity('x-api-key')
  @Get('data')
  @UseGuards(ApiKeyGuard)
  @UseInterceptors(UsageInterceptor)
  getData() {
    return {
      message:
        'Protected data — your API key is valid and this request is logged.',
    };
  }
}
