import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('root')
@Controller()
export class AppController {
  @ApiOperation({ summary: 'ATS API welcome message' })
  @Get()
  root() {
    return {
      name: 'Applicant Tracking System API',
      version: '1.0.0',
      docs: '/docs',
      health: '/health',
    };
  }
}
