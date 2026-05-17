import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'crypto';
import { ApiKey } from './entities/api-key.entity';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { UpdateApiKeyDto } from './dto/update-api-key.dto';

@Injectable()
export class ApiKeysService {
  constructor(
    @InjectRepository(ApiKey)
    private readonly apiKeysRepo: Repository<ApiKey>,
  ) {}

  create(userId: number, dto: CreateApiKeyDto): Promise<ApiKey> {
    const key = `sk_${crypto.randomBytes(32).toString('hex')}`;
    const apiKey = this.apiKeysRepo.create({
      key,
      name: dto.name ?? 'My API Key',
      userId,
    });
    return this.apiKeysRepo.save(apiKey);
  }

  findAllByUser(userId: number): Promise<ApiKey[]> {
    return this.apiKeysRepo.find({ where: { userId } });
  }

  findByKey(key: string): Promise<ApiKey | null> {
    return this.apiKeysRepo.findOne({ where: { key, active: true } });
  }

  async update(id: number, userId: number, dto: UpdateApiKeyDto): Promise<ApiKey> {
    const apiKey = await this.apiKeysRepo.findOne({ where: { id } });
    if (!apiKey) throw new NotFoundException('API key not found');
    if (apiKey.userId !== userId) throw new ForbiddenException();
    if (dto.name !== undefined) apiKey.name = dto.name;
    return this.apiKeysRepo.save(apiKey);
  }

  async deactivate(id: number, userId: number): Promise<{ message: string }> {
    const apiKey = await this.apiKeysRepo.findOne({ where: { id } });
    if (!apiKey) throw new NotFoundException('API key not found');
    if (apiKey.userId !== userId) throw new ForbiddenException();
    apiKey.active = false;
    await this.apiKeysRepo.save(apiKey);
    return { message: 'API key revoked' };
  }
}