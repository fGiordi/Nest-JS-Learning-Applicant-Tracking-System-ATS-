import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usage } from './entities/usage.entity';
import { ApiKey } from '../api-keys/entities/api-key.entity';
import { WebhooksService } from '../webhooks/webhooks.service';
import { UsersService } from '../users/users.service';
import { Plan, PLAN_DAILY_LIMITS } from '../common/plans';

@Injectable()
export class UsageService {
  constructor(
    @InjectRepository(Usage)
    private readonly usageRepo: Repository<Usage>,
    private readonly webhooksService: WebhooksService,
    private readonly usersService: UsersService,
  ) {}

  async log(apiKeyId: number, endpoint: string, method: string, statusCode = 200): Promise<void> {
    const usage = this.usageRepo.create({ apiKeyId, endpoint, method, statusCode });
    await this.usageRepo.save(usage);
  }

  async isRateLimited(apiKey: ApiKey): Promise<boolean> {
    const user = await this.usersService.findById(apiKey.userId);
    if (!user) return true;

    const dailyLimit = PLAN_DAILY_LIMITS[user.plan];
    if (dailyLimit === Infinity) return false;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const count = await this.usageRepo
      .createQueryBuilder('usage')
      .leftJoin('usage.apiKey', 'key')
      .where('key.userId = :userId', { userId: apiKey.userId })
      .andWhere('usage.timestamp >= :startOfDay', { startOfDay })
      .getCount();

    return count >= dailyLimit;
  }

  async handleLimitExceeded(apiKey: ApiKey): Promise<void> {
    await this.webhooksService.trigger(apiKey.userId, 'usage_limit_exceeded', {
      apiKeyId: apiKey.id,
      apiKeyName: apiKey.name,
    });
  }

  async getStatsByUser(userId: number) {
    const user = await this.usersService.findById(userId);
    const plan = user?.plan ?? Plan.FREE;
    const dailyLimit = PLAN_DAILY_LIMITS[plan];

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [totalsRow, byDay, byKey, requestsToday] = await Promise.all([
      this.usageRepo
        .createQueryBuilder('usage')
        .leftJoin('usage.apiKey', 'apiKey')
        .where('apiKey.userId = :userId', { userId })
        .select('COUNT(*)', 'total')
        .getRawOne<{ total: string }>(),

      this.usageRepo
        .createQueryBuilder('usage')
        .leftJoin('usage.apiKey', 'apiKey')
        .where('apiKey.userId = :userId', { userId })
        .select("strftime('%Y-%m-%d', usage.timestamp)", 'date')
        .addSelect('COUNT(*)', 'count')
        .groupBy("strftime('%Y-%m-%d', usage.timestamp)")
        .orderBy('date', 'DESC')
        .limit(30)
        .getRawMany<{ date: string; count: string }>(),

      this.usageRepo
        .createQueryBuilder('usage')
        .leftJoin('usage.apiKey', 'apiKey')
        .where('apiKey.userId = :userId', { userId })
        .select('apiKey.id', 'keyId')
        .addSelect('apiKey.name', 'keyName')
        .addSelect('COUNT(*)', 'total')
        .addSelect(
          `SUM(CASE WHEN usage.timestamp >= :startOfDay THEN 1 ELSE 0 END)`,
          'today',
        )
        .setParameter('startOfDay', startOfDay.toISOString())
        .groupBy('apiKey.id')
        .addGroupBy('apiKey.name')
        .getRawMany<{ keyId: number; keyName: string; total: string; today: string }>(),

      this.usageRepo
        .createQueryBuilder('usage')
        .leftJoin('usage.apiKey', 'apiKey')
        .where('apiKey.userId = :userId', { userId })
        .andWhere('usage.timestamp >= :startOfDay', { startOfDay })
        .getCount(),
    ]);

    return {
      plan,
      dailyLimit: dailyLimit === Infinity ? 'unlimited' : dailyLimit,
      requestsToday,
      total: Number(totalsRow?.total ?? 0),
      byDay: byDay.map((row) => ({ date: row.date, count: Number(row.count) })),
      byKey: byKey.map((row) => ({
        keyId: Number(row.keyId),
        keyName: row.keyName,
        total: Number(row.total),
        today: Number(row.today ?? 0),
      })),
    };
  }
}
