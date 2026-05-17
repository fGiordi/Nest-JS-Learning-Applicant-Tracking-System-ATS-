import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { UsageService } from './usage.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('usage')
@ApiBearerAuth()
@Controller('usage')
@UseGuards(JwtAuthGuard)
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @ApiOperation({ summary: 'Get usage stats for the current user (last 30 days)' })
  @Get()
  getStats(@Request() req: { user: { id: number } }) {
    return this.usageService.getStatsByUser(req.user.id);
  }
}