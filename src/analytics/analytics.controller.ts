import { Controller, Get, Param, ParseIntPipe, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, User } from '../users/entities/user.entity';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.EMPLOYER, Role.ADMIN)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @ApiOperation({ summary: 'Applicant funnel for a specific job' })
  @Get('jobs/:id')
  jobStats(@Param('id', ParseIntPipe) id: number) {
    return this.analyticsService.jobStats(id);
  }

  @ApiOperation({ summary: "Overview of the current employer's jobs and applicant counts" })
  @Get('overview')
  overview(@Request() req: { user: User }) {
    return this.analyticsService.employerOverview(req.user.id);
  }
}
