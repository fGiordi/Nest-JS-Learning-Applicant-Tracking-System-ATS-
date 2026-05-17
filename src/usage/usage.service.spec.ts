import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsageService } from './usage.service';
import { Usage } from './entities/usage.entity';
import { WebhooksService } from '../webhooks/webhooks.service';
import { UsersService } from '../users/users.service';
import { Plan } from '../common/plans';

const mockApiKey = { id: 1, name: 'Test Key', userId: 1 };

const makeQb = (count: number) => ({
  leftJoin: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  addSelect: jest.fn().mockReturnThis(),
  groupBy: jest.fn().mockReturnThis(),
  addGroupBy: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  setParameter: jest.fn().mockReturnThis(),
  getCount: jest.fn().mockResolvedValue(count),
  getRawOne: jest.fn().mockResolvedValue({ total: String(count) }),
  getRawMany: jest.fn().mockResolvedValue([]),
});

describe('UsageService', () => {
  let service: UsageService;
  let usageRepo: { createQueryBuilder: jest.Mock; create: jest.Mock; save: jest.Mock };
  let usersService: { findById: jest.Mock };
  let webhooksService: { trigger: jest.Mock };

  beforeEach(async () => {
    usageRepo = {
      createQueryBuilder: jest.fn(),
      create: jest.fn().mockImplementation((d) => d),
      save: jest.fn().mockResolvedValue({}),
    };
    usersService = { findById: jest.fn() };
    webhooksService = { trigger: jest.fn().mockResolvedValue(undefined) };

    const module = await Test.createTestingModule({
      providers: [
        UsageService,
        { provide: getRepositoryToken(Usage), useValue: usageRepo },
        { provide: UsersService, useValue: usersService },
        { provide: WebhooksService, useValue: webhooksService },
      ],
    }).compile();

    service = module.get(UsageService);
  });

  // ── isRateLimited ───────────────────────────────────────────────────

  describe('isRateLimited', () => {
    it('returns false when usage is under the daily limit', async () => {
      usersService.findById.mockResolvedValue({ plan: Plan.FREE });
      usageRepo.createQueryBuilder.mockReturnValue(makeQb(50));

      expect(await service.isRateLimited(mockApiKey as never)).toBe(false);
    });

    it('returns true when usage is at the daily limit', async () => {
      usersService.findById.mockResolvedValue({ plan: Plan.FREE });
      usageRepo.createQueryBuilder.mockReturnValue(makeQb(100));

      expect(await service.isRateLimited(mockApiKey as never)).toBe(true);
    });

    it('returns true when usage exceeds the daily limit', async () => {
      usersService.findById.mockResolvedValue({ plan: Plan.FREE });
      usageRepo.createQueryBuilder.mockReturnValue(makeQb(150));

      expect(await service.isRateLimited(mockApiKey as never)).toBe(true);
    });

    it('returns false for enterprise plan regardless of count', async () => {
      usersService.findById.mockResolvedValue({ plan: Plan.ENTERPRISE });
      // createQueryBuilder should NOT be called for enterprise
      expect(await service.isRateLimited(mockApiKey as never)).toBe(false);
      expect(usageRepo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('returns true when user is not found', async () => {
      usersService.findById.mockResolvedValue(null);
      expect(await service.isRateLimited(mockApiKey as never)).toBe(true);
    });
  });

  // ── handleLimitExceeded ─────────────────────────────────────────────

  it('triggers a webhook with the usage_limit_exceeded event', async () => {
    await service.handleLimitExceeded(mockApiKey as never);

    expect(webhooksService.trigger).toHaveBeenCalledWith(
      1,
      'usage_limit_exceeded',
      { apiKeyId: 1, apiKeyName: 'Test Key' },
    );
  });

  // ── log ─────────────────────────────────────────────────────────────

  it('saves a usage record', async () => {
    await service.log(1, '/data', 'GET', 200);
    expect(usageRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ apiKeyId: 1, endpoint: '/data', method: 'GET', statusCode: 200 }),
    );
  });
});
