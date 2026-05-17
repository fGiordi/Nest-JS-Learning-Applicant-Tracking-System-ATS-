import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ApiKeysService } from './api-keys.service';
import { ApiKey } from './entities/api-key.entity';

const mockKey = { id: 1, key: 'sk_abc', name: 'Test Key', active: true, userId: 1 };

describe('ApiKeysService', () => {
  let service: ApiKeysService;
  let repo: { create: jest.Mock; save: jest.Mock; find: jest.Mock; findOne: jest.Mock };

  beforeEach(async () => {
    repo = {
      create: jest.fn().mockImplementation((data) => ({ ...data })),
      save: jest.fn().mockImplementation((entity) => Promise.resolve({ id: 1, ...entity })),
      find: jest.fn().mockResolvedValue([mockKey]),
      findOne: jest.fn(),
    };

    const module = await Test.createTestingModule({
      providers: [
        ApiKeysService,
        { provide: getRepositoryToken(ApiKey), useValue: repo },
      ],
    }).compile();

    service = module.get(ApiKeysService);
  });

  // ── create ──────────────────────────────────────────────────────────

  describe('create', () => {
    it('generates a key with the sk_ prefix', async () => {
      const result = await service.create(1, { name: 'My Key' });
      expect(result.key).toMatch(/^sk_[a-f0-9]{64}$/);
    });

    it('uses the provided name', async () => {
      const result = await service.create(1, { name: 'Named Key' });
      expect(result.name).toBe('Named Key');
    });

    it('defaults the name when none is provided', async () => {
      const result = await service.create(1, {});
      expect(result.name).toBe('My API Key');
    });
  });

  // ── findAllByUser ───────────────────────────────────────────────────

  it('returns all keys for a user', async () => {
    const result = await service.findAllByUser(1);
    expect(repo.find).toHaveBeenCalledWith({ where: { userId: 1 } });
    expect(result).toEqual([mockKey]);
  });

  // ── update ──────────────────────────────────────────────────────────

  describe('update', () => {
    it('renames the key', async () => {
      repo.findOne.mockResolvedValue({ ...mockKey });
      await service.update(1, 1, { name: 'Renamed' });
      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'Renamed' }));
    });

    it('throws ForbiddenException when key belongs to a different user', async () => {
      repo.findOne.mockResolvedValue({ ...mockKey, userId: 99 });
      await expect(service.update(1, 1, { name: 'X' })).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException when key does not exist', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.update(999, 1, { name: 'X' })).rejects.toThrow(NotFoundException);
    });
  });

  // ── deactivate ──────────────────────────────────────────────────────

  describe('deactivate', () => {
    it('sets active to false', async () => {
      repo.findOne.mockResolvedValue({ ...mockKey });
      await service.deactivate(1, 1);
      expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ active: false }));
    });

    it('throws ForbiddenException for another user\'s key', async () => {
      repo.findOne.mockResolvedValue({ ...mockKey, userId: 99 });
      await expect(service.deactivate(1, 1)).rejects.toThrow(ForbiddenException);
    });

    it('throws NotFoundException for a missing key', async () => {
      repo.findOne.mockResolvedValue(null);
      await expect(service.deactivate(999, 1)).rejects.toThrow(NotFoundException);
    });
  });
});
