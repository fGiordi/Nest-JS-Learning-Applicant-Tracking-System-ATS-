import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import { Webhook } from './entities/webhook.entity';
import { CreateWebhookDto } from './dto/create-webhook.dto';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectRepository(Webhook)
    private readonly webhooksRepo: Repository<Webhook>,
  ) {}

  create(userId: number, dto: CreateWebhookDto): Promise<Webhook> {
    const webhook = this.webhooksRepo.create({ userId, url: dto.url });
    return this.webhooksRepo.save(webhook);
  }

  findAllByUser(userId: number): Promise<Webhook[]> {
    return this.webhooksRepo.find({ where: { userId, active: true } });
  }

  async delete(id: number, userId: number): Promise<void> {
    const webhook = await this.webhooksRepo.findOne({ where: { id } });
    if (!webhook) throw new NotFoundException('Webhook not found');
    if (webhook.userId !== userId) throw new ForbiddenException();
    await this.webhooksRepo.remove(webhook);
  }

  async trigger(userId: number, event: string, data: Record<string, unknown>): Promise<void> {
    const webhooks = await this.findAllByUser(userId);

    this.logger.log(`trigger("${event}") → found ${webhooks.length} webhook(s) for userId=${userId}`);

    if (!webhooks.length) return;

    const payload = { event, data, timestamp: new Date().toISOString() };

    const results = await Promise.allSettled(
      webhooks.map((webhook) =>
        axios.post(webhook.url, payload, {
          timeout: 5000,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    for (const [i, result] of results.entries()) {
      const url = webhooks[i].url;
      if (result.status === 'fulfilled') {
        this.logger.log(`  ✓ ${url} → HTTP ${result.value.status}`);
      } else {
        this.logger.error(`  ✗ ${url} → ${result.reason}`);
      }
    }
  }
}
