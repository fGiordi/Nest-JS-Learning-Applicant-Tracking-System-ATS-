import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ApplicationsService } from './applications.service';
import { ApplyDto } from './dto/apply.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, User } from '../users/entities/user.entity';

@ApiTags('applications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @ApiOperation({ summary: 'Submit an application (candidate only)' })
  @UseGuards(RolesGuard)
  @Roles(Role.CANDIDATE)
  @Post()
  apply(@Body() dto: ApplyDto, @Request() req: { user: User }) {
    return this.applicationsService.apply(dto, req.user);
  }

  @ApiOperation({ summary: 'List all applications for a job (employer/admin)' })
  @UseGuards(RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Get('job/:jobId')
  byJob(@Param('jobId', ParseIntPipe) jobId: number, @Request() req: { user: User }) {
    return this.applicationsService.findByJob(jobId, req.user);
  }

  @ApiOperation({ summary: "List the current candidate's own applications" })
  @UseGuards(RolesGuard)
  @Roles(Role.CANDIDATE)
  @Get('mine')
  mine(@Request() req: { user: User }) {
    return this.applicationsService.findByCandidate(req.user.id);
  }

  @ApiOperation({ summary: 'Get a single application by id' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.applicationsService.findOne(id);
  }

  @ApiOperation({ summary: 'Update application status (employer/admin)' })
  @UseGuards(RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
    @Request() req: { user: User },
  ) {
    return this.applicationsService.updateStatus(id, dto, req.user);
  }

  @ApiOperation({ summary: 'Withdraw an application (candidate only)' })
  @UseGuards(RolesGuard)
  @Roles(Role.CANDIDATE)
  @Delete(':id/withdraw')
  @HttpCode(HttpStatus.NO_CONTENT)
  withdraw(@Param('id', ParseIntPipe) id: number, @Request() req: { user: User }) {
    return this.applicationsService.withdraw(id, req.user);
  }
}
