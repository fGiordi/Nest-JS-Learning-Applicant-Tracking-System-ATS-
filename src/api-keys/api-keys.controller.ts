import { Controller, Post, Get, Patch, Delete, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { UpdateApiKeyDto } from './dto/update-api-key.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('api-keys')
@ApiBearerAuth()
@Controller('api-keys')
@UseGuards(JwtAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @ApiOperation({ summary: 'Create a new API key' })
  @Post()
  create(@Request() req: { user: { id: number } }, @Body() dto: CreateApiKeyDto) {
    return this.apiKeysService.create(req.user.id, dto);
  }

  @ApiOperation({ summary: 'List all API keys for the current user' })
  @Get()
  findAll(@Request() req: { user: { id: number } }) {
    return this.apiKeysService.findAllByUser(req.user.id);
  }

  @ApiOperation({ summary: 'Rename an API key' })
  @Patch(':id')
  update(
    @Request() req: { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApiKeyDto,
  ) {
    return this.apiKeysService.update(id, req.user.id, dto);
  }

  @ApiOperation({ summary: 'Revoke an API key' })
  @Delete(':id')
  deactivate(@Request() req: { user: { id: number } }, @Param('id', ParseIntPipe) id: number) {
    return this.apiKeysService.deactivate(id, req.user.id);
  }
}
