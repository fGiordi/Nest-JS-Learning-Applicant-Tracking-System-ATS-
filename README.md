# Applicant Tracking System (ATS) API

A production-style backend for managing job postings and applications, built with NestJS. Demonstrates role-based access control, complex business workflows, status transitions, search & filtering, and analytics — the same core patterns used by platforms like Greenhouse, Lever, and Workable.

Built as a learning project (Project 3 in a NestJS portfolio) to showcase advanced backend engineering: RBAC, domain modelling, workflow orchestration, and reporting.

## Features

- **JWT Authentication** — register, login, `/me` endpoint
- **Role-Based Access Control** — three roles: `admin`, `employer`, `candidate` enforced on every endpoint
- **Job Postings** — create, update, delete, publish/unpublish, search by keyword, location, and tag
- **Applications** — submit with resume URL and cover letter, no duplicate applications per job
- **Status Workflow** — `applied → reviewing → interview → offer / rejected` (employer-driven)
- **Withdraw** — candidates can withdraw their own applications
- **Analytics** — applicant funnel per job, employer overview with total applicant counts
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
| Docs | Swagger / OpenAPI |
| Tests | Jest + Supertest |

## Database Schema

```mermaid
erDiagram
    USER {
        int id PK
        string email
        string password
        string role
        datetime createdAt
    }
    JOB {
        int id PK
        string title
        string description
        string location
        string status
        string tags
        int employerId FK
        datetime createdAt
        datetime updatedAt
    }
    APPLICATION {
        int id PK
        int jobId FK
        int candidateId FK
        string status
        string resumeUrl
        string coverLetter
        datetime appliedAt
        datetime updatedAt
    }

    USER ||--o{ JOB : "posts"
    USER ||--o{ APPLICATION : "submits"
    JOB ||--o{ APPLICATION : "receives"
```

## Roles & Permissions

| Action | admin | employer | candidate |
|---|:---:|:---:|:---:|
| Register / Login | ✓ | ✓ | ✓ |
| Create / edit / delete job | ✓ | own only | — |
| Publish / unpublish job | ✓ | own only | — |
| Search published jobs | ✓ | ✓ | ✓ |
| Submit application | — | — | ✓ |
| View applications for a job | ✓ | ✓ | — |
| View own applications | — | — | ✓ |
| Update application status | ✓ | ✓ | — |
| Withdraw application | — | — | ✓ |
| View analytics | ✓ | ✓ | — |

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

Creates four accounts, two published jobs, one draft job, and three applications across different workflow stages:

```bash
npm run seed
```

Demo accounts (all passwords: `password123`):

| Email | Role |
|---|---|
| `admin@ats.dev` | admin |
| `employer@acme.dev` | employer |
| `alice@candidate.dev` | candidate |
| `bob@candidate.dev` | candidate |

---

## API Reference

### Auth

**Register** (role defaults to `candidate`)
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"yourpassword","role":"employer"}'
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

---

### Jobs

**Search published jobs** (public)
```bash
# all published jobs
curl http://localhost:3000/jobs

# filter by keyword, location, and/or tag
curl "http://localhost:3000/jobs?q=nestjs&location=remote&tag=typescript"
```

**Get a single job** (public)
```bash
curl http://localhost:3000/jobs/1
```

**Create a job** (employer / admin)
```bash
curl -X POST http://localhost:3000/jobs \
  -H "Authorization: Bearer <employer_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Senior Backend Engineer",
    "description": "We are looking for a NestJS expert...",
    "location": "Remote",
    "tags": ["nestjs", "typescript", "remote"]
  }'
```

**Publish a job** (employer / admin)
```bash
curl -X PATCH http://localhost:3000/jobs/1/publish \
  -H "Authorization: Bearer <employer_token>"
```

**Unpublish a job**
```bash
curl -X PATCH http://localhost:3000/jobs/1/unpublish \
  -H "Authorization: Bearer <employer_token>"
```

**List your own job postings** (employer)
```bash
curl http://localhost:3000/jobs/my/listings \
  -H "Authorization: Bearer <employer_token>"
```

**Update a job**
```bash
curl -X PATCH http://localhost:3000/jobs/1 \
  -H "Authorization: Bearer <employer_token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Title"}'
```

**Delete a job**
```bash
curl -X DELETE http://localhost:3000/jobs/1 \
  -H "Authorization: Bearer <employer_token>"
```

---

### Applications

**Submit an application** (candidate)
```bash
curl -X POST http://localhost:3000/applications \
  -H "Authorization: Bearer <candidate_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": 1,
    "resumeUrl": "https://mysite.com/resume.pdf",
    "coverLetter": "I am excited about this role..."
  }'
```

**View applications for a job** (employer / admin)
```bash
curl http://localhost:3000/applications/job/1 \
  -H "Authorization: Bearer <employer_token>"
```

**View your own applications** (candidate)
```bash
curl http://localhost:3000/applications/mine \
  -H "Authorization: Bearer <candidate_token>"
```

**Update application status** (employer / admin)
```bash
curl -X PATCH http://localhost:3000/applications/1/status \
  -H "Authorization: Bearer <employer_token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"interview"}'
# status values: "applied" | "reviewing" | "interview" | "offer" | "rejected"
```

**Withdraw an application** (candidate)
```bash
curl -X DELETE http://localhost:3000/applications/1/withdraw \
  -H "Authorization: Bearer <candidate_token>"
```

---

### Analytics

**Applicant funnel for a job** (employer / admin)
```bash
curl http://localhost:3000/analytics/jobs/1 \
  -H "Authorization: Bearer <employer_token>"
```

Response:
```json
{
  "jobId": 1,
  "total": 5,
  "funnel": {
    "applied": 2,
    "reviewing": 1,
    "interview": 1,
    "offer": 0,
    "rejected": 1
  }
}
```

**Employer overview** (employer / admin)
```bash
curl http://localhost:3000/analytics/overview \
  -H "Authorization: Bearer <employer_token>"
```

Response:
```json
{
  "totalJobs": 3,
  "publishedJobs": 2,
  "totalApplicants": 7,
  "jobs": [
    { "jobId": 1, "title": "Senior NestJS Backend Engineer", "status": "published", "applicants": 5 },
    { "jobId": 2, "title": "Frontend React Developer", "status": "published", "applicants": 2 },
    { "jobId": 3, "title": "DevOps Engineer", "status": "draft", "applicants": 0 }
  ]
}
```

---

### Health

```bash
curl http://localhost:3000/health
```

---

## Application Status Workflow

```
[candidate submits]
       │
       ▼
   APPLIED
       │
       ▼  (employer reviews)
  REVIEWING
       │
       ▼  (employer schedules interview)
  INTERVIEW
       │
      / \
     /   \
   OFFER  REJECTED
```

Business rules enforced:
- Candidates can only apply to **published** jobs
- One application per candidate per job (duplicate → `409 Conflict`)
- Only employers or admins can advance the status
- Only the owning candidate can withdraw

---

## How RBAC Works

```
Request → JwtAuthGuard   → verifies Bearer token, attaches user to req
        → RolesGuard     → reads @Roles() metadata, checks user.role
        → Controller     → business logic runs with req.user
```

The `@Roles()` decorator is applied at the handler or controller level:

```typescript
@Roles(Role.EMPLOYER, Role.ADMIN)
@Patch(':id/publish')
publish(@Param('id') id: number, @Request() req) {
  return this.jobsService.publish(id, req.user);
}
```

---

## Tests

```bash
# unit tests
npm test

# unit tests with coverage
npm run test:cov

# e2e tests
npm run test:e2e
```

---

## Project Structure

```
src/
├── auth/                  # JWT auth, register/login, @me endpoint
│   ├── dto/               # RegisterDto (with role), LoginDto
│   ├── guards/            # JwtAuthGuard
│   └── strategies/        # JwtStrategy — validates token, loads user
├── users/                 # User entity (id, email, password, role)
├── jobs/                  # Job CRUD, publish/unpublish, search/filter
│   ├── dto/               # CreateJobDto, UpdateJobDto, SearchJobsDto
│   └── entities/          # Job entity (title, description, location, tags, status)
├── applications/          # Apply, status workflow, withdraw
│   ├── dto/               # ApplyDto, UpdateStatusDto
│   └── entities/          # Application entity with ApplicationStatus enum
├── analytics/             # Funnel per job, employer overview
├── health/                # GET /health via @nestjs/terminus
├── common/
│   ├── decorators/        # @Roles() — sets metadata for RolesGuard
│   ├── guards/            # RolesGuard — enforces role requirements
│   ├── filters/           # GlobalExceptionFilter — consistent error shape
│   └── middleware/        # RequestLoggerMiddleware — request/response logging
├── app.module.ts
├── main.ts                # Bootstrap, Swagger config, global pipes/filters
└── seed.ts                # Demo data: 4 users, 3 jobs, 3 applications
```
