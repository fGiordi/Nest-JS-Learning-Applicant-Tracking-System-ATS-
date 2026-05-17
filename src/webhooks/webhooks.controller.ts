import { Controller, Post, Get, Delete, Body, Param, UseGuards, Request, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { WebhooksService } from './webhooks.service';
import { CreateWebhookDto } from './dto/create-webhook.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('webhooks')
@ApiBearerAuth()
@Controller('webhooks')
@UseGuards(JwtAuthGuard)
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @ApiOperation({ summary: 'Register a webhook URL' })
  @Post()
  create(@Request() req: { user: { id: number } }, @Body() dto: CreateWebhookDto) {
    return this.webhooksService.create(req.user.id, dto);
  }

  @ApiOperation({ summary: 'List all registered webhooks' })
  @Get()
  findAll(@Request() req: { user: { id: number } }) {
    return this.webhooksService.findAllByUser(req.user.id);
  }

  @ApiOperation({ summary: 'Delete a webhook' })
  @Delete(':id')
  delete(@Request() req: { user: { id: number } }, @Param('id', ParseIntPipe) id: number) {
    return this.webhooksService.delete(id, req.user.id);
  }
}