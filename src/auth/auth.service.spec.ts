import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

const mockUser = { id: 1, email: 'test@test.com', password: 'hashed_pw', role: 'candidate' };

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<Pick<UsersService, 'findByEmail' | 'findById' | 'create'>>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: { sign: jest.fn().mockReturnValue('mock.jwt.token') },
        },
      ],
    }).compile();

    authService = module.get(AuthService);
    usersService = module.get(UsersService);
  });

  // ── register ────────────────────────────────────────────────────────

  describe('register', () => {
    it('hashes the password and returns a JWT', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(mockUser as never);

      const result = await authService.register({ email: 'test@test.com', password: 'password123' });

      expect(usersService.create).toHaveBeenCalledWith(
        'test@test.com',
        expect.stringMatching(/^\$2/), // bcrypt hash starts with $2
        undefined,
      );
      expect(result.accessToken).toBe('mock.jwt.token');
      expect(result.user).toEqual({ id: 1, email: 'test@test.com', role: 'candidate' });
    });

    it('throws ConflictException when email is already taken', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser as never);

      await expect(
        authService.register({ email: 'test@test.com', password: 'password123' }),
      ).rejects.toThrow(ConflictException);

      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  // ── login ───────────────────────────────────────────────────────────

  describe('login', () => {
    it('returns a JWT for correct credentials', async () => {
      const hashed = await bcrypt.hash('password123', 1);
      usersService.findByEmail.mockResolvedValue({ ...mockUser, password: hashed } as never);

      const result = await authService.login({ email: 'test@test.com', password: 'password123' });

      expect(result.accessToken).toBe('mock.jwt.token');
    });

    it('throws UnauthorizedException for unknown email', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'nobody@test.com', password: 'password123' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const hashed = await bcrypt.hash('correct-password', 1);
      usersService.findByEmail.mockResolvedValue({ ...mockUser, password: hashed } as never);

      await expect(
        authService.login({ email: 'test@test.com', password: 'wrong-password' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
