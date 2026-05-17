# API Platform

A production-ready API key management platform built with NestJS. Demonstrates JWT authentication, plan-based rate limiting, usage tracking, and webhook delivery — the same core pattern used by platforms like Stripe, Twilio, and SendGrid.

Built as a learning project to explore NestJS patterns: modules, guards, interceptors, middleware, filters, and dependency injection.

## Features

- **JWT Authentication** — register, login, `/me` endpoint
- **Subscription Plans** — Free (100 req/day), Pro (10,000 req/day), Enterprise (unlimited)
- **API Key Management** — create, list, rename, deactivate keys with `sk_` prefix
- **Per-User Rate Limiting** — daily limit enforced across all keys per user
- **Usage Analytics** — request counts by day and by key, total lifetime usage
- **Webhooks** — HTTP POST fired to your URL when a user hits their daily limit
- **Health Check** — `GET /health` with database connectivity check
- **Swagger UI** — interactive API docs at `/docs`
- **Security** — Helmet headers, bcrypt password hashing, password never returned in responses
- **Structured Logging** — every request logged with method, path, status, and duration

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 11 |
| Language | TypeScript 5 |
| Database | SQLite (via better-sqlite3) |
| ORM | TypeORM 0.3 |
| Auth | JWT + Passport |
| Validation | class-validator + Joi |
| HTTP Client | Axios (webhook delivery) |
| Docs | Swagger / OpenAPI |
| Tests | Jest + Supertest |

## Database Schema

```mermaid
erDiagram
    USER {
        int id PK
        string email
        string password
        string plan
        datetime createdAt
    }
    API_KEY {
        int id PK
        string key
        string name
        boolean active
        int userId FK
        datetime createdAt
    }
    USAGE {
        int id PK
        int apiKeyId FK
        string endpoint
        string method
        int statusCode
        datetime timestamp
    }
    WEBHOOK {
        int id PK
        string url
        boolean active
        int userId FK
        datetime createdAt
    }

    USER ||--o{ API_KEY : "owns"
    USER ||--o{ WEBHOOK : "registers"
    API_KEY ||--o{ USAGE : "generates"
```

## Getting Started

### Prerequisites

- Node.js >= 20
- npm >= 10

### Install

```bash
npm install
```

### Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set a strong `JWT_SECRET` (minimum 16 characters).

### Run

```bash
# development (watch mode)
npm run start:dev

# production build
npm run build && npm run start:prod
```

Server starts at `http://localhost:3000`.
Swagger UI at `http://localhost:3000/docs`.

### Seed demo data

Creates two users (`free@demo.com` / `pro@demo.com`, password `password123`), three API keys, and a webhook:

```bash
npm run seed
```

---

## API Reference

### Auth

**Register**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword"}'
```

**Login**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword"}'
```

**Get current user**
```bash
curl http://localhost:3000/auth/me \
  -H "Authorization: Bearer <token>"
```

**Update plan**
```bash
curl -X PATCH http://localhost:3000/auth/plan \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"plan":"pro"}'
# plan values: "free" | "pro" | "enterprise"
```

---

### API Keys

**Create a key**
```bash
curl -X POST http://localhost:3000/api-keys \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"My Key"}'
# returns { key: "sk_...", ... } — store this, it is only shown once
```

**List your keys**
```bash
curl http://localhost:3000/api-keys \
  -H "Authorization: Bearer <token>"
```

**Rename a key**
```bash
curl -X PATCH http://localhost:3000/api-keys/1 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Production Key"}'
```

**Deactivate a key**
```bash
curl -X DELETE http://localhost:3000/api-keys/1 \
  -H "Authorization: Bearer <token>"
```

---

### Protected Endpoint (API key auth)

```bash
curl http://localhost:3000/data \
  -H "x-api-key: sk_your_key_here"
```

Returns `{ message, plan, requestsToday, dailyLimit }`. Once the daily limit is hit, returns `429 Too Many Requests` and fires any registered webhooks.

---

### Usage Stats

```bash
curl http://localhost:3000/usage \
  -H "Authorization: Bearer <token>"
```

Response:
```json
{
  "plan": "free",
  "dailyLimit": 100,
  "requestsToday": 12,
  "total": 340,
  "byDay": [{ "date": "2025-01-15", "count": 12 }],
  "byKey": [{ "keyId": 1, "name": "My Key", "count": 340 }]
}
```

---

### Webhooks

**Register a webhook URL**
```bash
curl -X POST http://localhost:3000/webhooks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://webhook.site/your-id"}'
```

**List webhooks**
```bash
curl http://localhost:3000/webhooks \
  -H "Authorization: Bearer <token>"
```

**Deactivate a webhook**
```bash
curl -X DELETE http://localhost:3000/webhooks/1 \
  -H "Authorization: Bearer <token>"
```

Webhook payload fired on rate limit:
```json
{
  "event": "rate_limit.exceeded",
  "userId": 1,
  "plan": "free",
  "dailyLimit": 100,
  "timestamp": "2025-01-15T10:30:00.000Z"
}
```

---

### Health

```bash
curl http://localhost:3000/health
```

---

## How It Works

```
Request → ApiKeyGuard → validates x-api-key header
                      → checks key exists + is active
                      → checks per-user daily usage vs plan limit
                      → if limited: fires webhooks → 429
                      → if ok: attaches apiKey to request

        → Controller handles request

        → UsageInterceptor → logs usage record after response
```

Rate limiting is per **user**, not per key. A user with multiple active keys shares one daily quota — they cannot bypass limits by creating more keys.

---

## Tests

```bash
# unit tests
npm test

# unit tests with coverage
npm run test:cov

# e2e tests (uses in-memory SQLite, no real DB touched)
npm run test:e2e
```

---

## Project Structure

```
src/
├── auth/           # JWT auth, register/login, plan management
├── api-keys/       # API key CRUD, ApiKeyGuard, rate limiting
├── usage/          # UsageInterceptor, stats, isRateLimited logic
├── webhooks/       # Webhook CRUD, HTTP delivery via axios
├── users/          # User entity and service
├── health/         # GET /health via @nestjs/terminus
├── common/
│   ├── filters/    # GlobalExceptionFilter — consistent error shape
│   ├── middleware/ # RequestLoggerMiddleware — request/response logging
│   └── plans.ts    # Plan enum and daily limits
├── app.module.ts
├── main.ts
└── seed.ts
```
