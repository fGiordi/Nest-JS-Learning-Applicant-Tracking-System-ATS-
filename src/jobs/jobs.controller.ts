import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { SearchJobsDto } from './dto/search-jobs.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role, User } from '../users/entities/user.entity';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @ApiOperation({ summary: 'Search published jobs (public)' })
  @Get()
  findAll(@Query() search: SearchJobsDto) {
    return this.jobsService.findAll(search);
  }

  @ApiOperation({ summary: 'Get a single job by id (public)' })
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.jobsService.findOne(id);
  }

  @ApiOperation({ summary: 'Create a job posting (employer only)' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateJobDto, @Request() req: { user: User }) {
    return this.jobsService.create(dto, req.user);
  }

  @ApiOperation({ summary: "List the current employer's own jobs" })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Get('my/listings')
  myJobs(@Request() req: { user: User }) {
    return this.jobsService.findAllForEmployer(req.user.id);
  }

  @ApiOperation({ summary: 'Update a job (owner or admin)' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJobDto,
    @Request() req: { user: User },
  ) {
    return this.jobsService.update(id, dto, req.user);
  }

  @ApiOperation({ summary: 'Publish a job (owner or admin)' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Patch(':id/publish')
  publish(@Param('id', ParseIntPipe) id: number, @Request() req: { user: User }) {
    return this.jobsService.publish(id, req.user);
  }

  @ApiOperation({ summary: 'Unpublish a job (owner or admin)' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Patch(':id/unpublish')
  unpublish(@Param('id', ParseIntPipe) id: number, @Request() req: { user: User }) {
    return this.jobsService.unpublish(id, req.user);
  }

  @ApiOperation({ summary: 'Delete a job (owner or admin)' })
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYER, Role.ADMIN)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number, @Request() req: { user: User }) {
    return this.jobsService.remove(id, req.user);
  }
}
