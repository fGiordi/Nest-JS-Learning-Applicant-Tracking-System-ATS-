import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// Use in-memory SQLite so e2e tests never touch database.sqlite
process.env.DB_PATH = ':memory:';

describe('API Platform (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;
  let apiKey: string;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ── Auth ─────────────────────────────────────────────────────────────

  describe('POST /auth/register', () => {
    it('creates a user and returns a JWT', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'e2e@test.com', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
      expect(res.body.user.email).toBe('e2e@test.com');
      accessToken = res.body.accessToken;
    });

    it('rejects duplicate email with 409', () =>
      request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'e2e@test.com', password: 'password123' })
        .expect(409));

    it('rejects short password with 400', () =>
      request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'new@test.com', password: 'short' })
        .expect(400));
  });

  describe('POST /auth/login', () => {
    it('returns a JWT for valid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'e2e@test.com', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toBeDefined();
    });

    it('returns 401 for wrong password', () =>
      request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'e2e@test.com', password: 'wrongpassword' })
        .expect(401));
  });

  // ── API Keys ──────────────────────────────────────────────────────────

  describe('POST /api-keys', () => {
    it('creates an API key', async () => {
      const res = await request(app.getHttpServer())
        .post('/api-keys')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'E2E Test Key' })
        .expect(201);

      expect(res.body.key).toMatch(/^sk_/);
      expect(res.body.active).toBe(true);
      apiKey = res.body.key;
    });

    it('returns 401 without a token', () =>
      request(app.getHttpServer()).post('/api-keys').send({ name: 'X' }).expect(401));
  });

  // ── Protected endpoint ────────────────────────────────────────────────

  describe('GET /data', () => {
    it('succeeds with a valid API key', () =>
      request(app.getHttpServer())
        .get('/data')
        .set('x-api-key', apiKey)
        .expect(200));

    it('returns 401 with no API key', () =>
      request(app.getHttpServer()).get('/data').expect(401));

    it('returns 401 with a fake API key', () =>
      request(app.getHttpServer())
        .get('/data')
        .set('x-api-key', 'sk_fake')
        .expect(401));
  });

  // ── Usage ─────────────────────────────────────────────────────────────

  describe('GET /usage', () => {
    it('returns stats with plan info and per-key breakdown', async () => {
      const res = await request(app.getHttpServer())
        .get('/usage')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.plan).toBe('free');
      expect(res.body.dailyLimit).toBe(100);
      expect(res.body.requestsToday).toBeGreaterThanOrEqual(1);
      expect(res.body.byKey).toBeInstanceOf(Array);
      expect(res.body.byKey[0].keyName).toBe('E2E Test Key');
    });
  });
});
